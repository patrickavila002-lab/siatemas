"use client";

import type { ProdutoItem } from "@/components/tenant/produtos/types";
import { formatarMoeda } from "@/lib/format";
import { cn } from "@/lib/cn";
import { Button } from "@/components/ui/button";
import { RowMenu } from "@/components/ui/row-menu";
import {
  Package,
  ShoppingCart,
  } from "lucide-react";

type ProdutoCardProps = {
  produto: ProdutoItem;
  onEditar: () => void;
  onVender: () => void;
  onMovimentacoes: () => void;
  onAjustarEstoque: () => void;
  onAlternarAtivo: () => void;
  onExcluir: () => void;
};

function calcMargem(precoVenda: number, precoCusto: number | null): number | null {
  if (precoCusto == null || precoVenda <= 0) return null;
  return Math.round(((precoVenda - precoCusto) / precoVenda) * 100);
}

function estoqueStatus(atual: number, minimo: number) {
  if (atual <= minimo) return "critico" as const;
  if (atual <= minimo * 2) return "atencao" as const;
  return "ok" as const;
}

export function ProdutoCard({
  produto: p,
  onEditar,
  onVender,
  onMovimentacoes,
  onAjustarEstoque,
  onAlternarAtivo,
  onExcluir,
}: ProdutoCardProps) {
  const margem = calcMargem(p.precoVenda, p.precoCusto);
  const status = estoqueStatus(p.estoque, p.estoqueMinimo);

  return (
    <li className={cn("flex items-center gap-4 px-5 py-3", !p.ativo && "opacity-70")}>
      <div className="size-12 shrink-0 overflow-hidden rounded-lg border border-border bg-[color-mix(in_srgb,var(--foreground)_4%,transparent)]">
        {p.foto ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={p.foto} alt="" className="size-full object-cover" />
        ) : (
          <div className="flex size-full items-center justify-center text-aco">
            <Package className="size-5" strokeWidth={1.5} />
          </div>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-semibold text-foreground">
          {p.nome}
          {!p.ativo ? <span className="ml-2 text-xs font-medium text-aco">Inativo</span> : null}
          {p.destaque ? <span className="ml-2 text-xs font-medium text-aco">Mais vendido</span> : null}
          {p.emPromocao ? <span className="ml-2 text-xs font-medium text-aco">Promoção</span> : null}
        </p>
        <p className="truncate text-sm text-aco">
          {p.categoria ? `${p.categoria.nome} · ` : ""}
          <span className={cn(status === "critico" && "plataforma-texto-perigo font-medium")}>
            {p.estoque} un. em estoque
          </span>{" "}
          (mín. {p.estoqueMinimo})
          {margem != null ? ` · margem ${margem}%` : ""}
        </p>
      </div>
      <div className="hidden shrink-0 text-right sm:block">
        {p.emPromocao ? (
          <p className="text-xs text-aco line-through">{formatarMoeda(p.precoVenda)}</p>
        ) : null}
        <p className="text-[15px] font-semibold tabular-nums text-foreground">
          {formatarMoeda(p.precoAtual)}
        </p>
      </div>
      <Button
        type="button"
        variant="secondary"
        size="sm"
        onClick={onVender}
        disabled={!p.ativo}
        className="shrink-0 gap-1.5"
      >
        <ShoppingCart className="h-4 w-4" />
        Vender
      </Button>
      <RowMenu
        itens={[
          { label: "Editar", onSelect: onEditar },
          { label: "Ver movimentações", onSelect: onMovimentacoes },
          { label: "Ajustar estoque", onSelect: onAjustarEstoque },
          { label: p.ativo ? "Desativar produto" : "Reativar produto", onSelect: onAlternarAtivo },
          { label: "Excluir produto", destrutivo: true, onSelect: onExcluir },
        ]}
      />
    </li>
  );
}
