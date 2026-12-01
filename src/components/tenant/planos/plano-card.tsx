"use client";

import type { PlanoItem } from "@/components/tenant/planos/types";
import { formatarMoeda } from "@/lib/format";
import { cn } from "@/lib/cn";
import { RowMenu } from "@/components/ui/row-menu";
import type { ReactNode } from "react";

type PlanoCardProps = {
  plano: PlanoItem;
  index: number;
  onEditar: () => void;
  onVerAssinantes: () => void;
  onAlternarAtivo: () => void;
  onExcluir: () => void;
  /** Negociador Trato: quem já paga mais do que este plano custa. */
  trato?: ReactNode;
};

export function PlanoCard({
  plano,
  onEditar,
  onVerAssinantes,
  onAlternarAtivo,
  onExcluir,
  trato,
}: PlanoCardProps) {
  const servicosVisiveis = plano.servicos.slice(0, 5);
  const extras = plano.servicos.length - servicosVisiveis.length;

  return (
    <li>
    <div className={cn("flex items-center gap-4 px-5 py-4", !plano.ativo && "opacity-60")}>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-semibold text-foreground">
          {plano.nome}
          {!plano.ativo ? (
            <span className="ml-2 text-xs font-medium text-aco">Inativo</span>
          ) : null}
        </p>
        <p className="mt-0.5 truncate text-sm text-aco">
          {plano.duracaoDias} dias ·{" "}
          {plano.limiteUsos == null ? "usos ilimitados" : `até ${plano.limiteUsos} usos`}
          {servicosVisiveis.length > 0
            ? ` · ${servicosVisiveis.map((s) => s.nome).join(", ")}${extras > 0 ? ` +${extras}` : ""}`
            : ""}
        </p>
      </div>
      <div className="hidden shrink-0 text-right sm:block">
        <p className="text-[15px] font-semibold tabular-nums text-foreground">
          {formatarMoeda(plano.preco)}
        </p>
        <p className="text-xs text-aco">
          {plano.totalAssinantes} assinante{plano.totalAssinantes !== 1 ? "s" : ""}
        </p>
      </div>
      <RowMenu
        itens={[
          { label: "Editar", onSelect: onEditar },
          { label: "Ver assinantes", onSelect: onVerAssinantes },
          { label: plano.ativo ? "Desativar" : "Ativar", onSelect: onAlternarAtivo },
          { label: "Excluir", destrutivo: true, onSelect: onExcluir },
        ]}
      />
    </div>
    {trato}
    </li>
  );
}
