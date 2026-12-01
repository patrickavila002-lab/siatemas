"use client";

import type { GatilhoFiltro, ProdutoItem } from "@/components/tenant/produtos/types";
import styles from "@/components/tenant/produtos/produtos.module.css";
import { cn } from "@/lib/cn";
import {
  Package,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

type GatilhosCardProps = {
  produtos: ProdutoItem[];
  onFiltroEstoqueCritico: () => void;
  onFiltroParado: () => void;
  onPromocaoProduto: (produto: ProdutoItem) => void;
};

type AlertaConfig = {
  key: string;
  tipo: "critico" | "atencao" | "info";
  icon: LucideIcon;
  titulo: string;
  descricao: string;
  acao?: string;
  onClick?: () => void;
};

const TIPO_STYLES = {
  critico: {
    border: "var(--produtos-danger)",
    bg: "color-mix(in srgb, var(--produtos-danger) 10%, var(--card))",
    icon: "text-[var(--produtos-danger)]",
  },
  atencao: {
    border: "var(--produtos-warning)",
    bg: "color-mix(in srgb, var(--produtos-warning) 10%, var(--card))",
    icon: "text-[var(--produtos-warning)]",
  },
  // Informativo (não é status): neutro, sem a cor do nicho.
  info: {
    border: "var(--border)",
    bg: "var(--card)",
    icon: "text-[var(--muted-foreground)]",
  },
};

export function GatilhosCard({
  produtos,
  onFiltroEstoqueCritico: _onFiltroEstoqueCritico,
  onFiltroParado,
  onPromocaoProduto,
}: GatilhosCardProps) {
  const saindoRapido = produtos.filter((p) => p.giroEstoque > 0.5 && p.estoque > 0);
  const parados = produtos.filter((p) => p.diasSemVenda > 30 && p.estoque > 0);
  const estoqueAlto = produtos.filter(
    (p) => p.estoque > p.estoqueMinimo * 5 && p.giroEstoque < 0.1 && p.estoque > 0,
  );

  const alertas: AlertaConfig[] = [];

  for (const p of saindoRapido.slice(0, 3)) {
    alertas.push({
      key: `rapido-${p.id}`,
      tipo: "atencao",
      icon: TrendingUp,
      titulo: "Saindo rápido",
      descricao: `${p.nome} está saindo rápido — considere repor o estoque.`,
    });
  }

  if (parados.length > 0) {
    alertas.push({
      key: "parado",
      tipo: "info",
      icon: Sparkles,
      titulo: "Produto parado",
      descricao: `${parados.length} produto(s) sem venda há mais de 30 dias.`,
      acao: "Criar promoção",
      onClick: () => {
        onFiltroParado();
        if (parados[0]) onPromocaoProduto(parados[0]);
      },
    });
  }

  for (const p of estoqueAlto.slice(0, 2)) {
    alertas.push({
      key: `alto-${p.id}`,
      tipo: "info",
      icon: Package,
      titulo: "Estoque alto",
      descricao: `${p.nome} tem estoque alto e baixo giro — avalie reposição.`,
    });
  }

  if (alertas.length === 0) return null;

  return (
    <div className={cn(styles.gatilhoScroll, "-mx-1 flex gap-4 overflow-x-auto px-1 pb-1")}>
      {alertas.map((a) => {
        const Icon = a.icon;
        const s = TIPO_STYLES[a.tipo];
        return (
          <div
            key={a.key}
            className={cn(styles.gatilhoCard, "flex items-start gap-4 rounded-xl border p-4")}
            style={{
              borderLeftWidth: 4,
              borderLeftColor: s.border,
              background: s.bg,
            }}
          >
            <div
              className={cn(
                "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                s.icon,
              )}
              style={{
                background: "color-mix(in srgb, var(--foreground) 5%, var(--card))",
              }}
            >
              <Icon className="h-6 w-6" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-[var(--foreground)]">{a.titulo}</p>
              <p className="mt-0.5 text-sm text-[var(--muted-foreground)]">{a.descricao}</p>
            </div>
            {a.acao && a.onClick ? (
              <button
                type="button"
                onClick={a.onClick}
                className="shrink-0 self-center rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 py-1.5 text-xs font-medium text-[var(--foreground)] transition hover:bg-[color-mix(in_srgb,var(--foreground)_5%,var(--card))]"
              >
                {a.acao}
              </button>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

export function matchesGatilhoFiltro(
  produto: ProdutoItem,
  filtro: GatilhoFiltro,
): boolean {
  if (!filtro) return true;
  if (filtro === "estoque_critico") {
    return produto.estoque <= produto.estoqueMinimo;
  }
  if (filtro === "parado") {
    return produto.diasSemVenda > 30 && produto.estoque > 0;
  }
  return true;
}
