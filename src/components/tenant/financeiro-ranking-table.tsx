"use client";

import type { RankingProfissionalItem } from "@/actions/tenant/financeiro";
import styles from "@/components/tenant/financeiro.module.css";
import { formatarMoeda } from "@/lib/format";
import { cn } from "@/lib/cn";
import {
  getFinanceiroStripeStyle,
  type FinanceiroStripeColor,
} from "@/lib/financeiro-stripe-visual";
import { BarChart3, Trophy, Users } from "lucide-react";

import { vocabDe } from "@/lib/nicho-vocabulario";

type FinanceiroRankingTableProps = {
  ranking: RankingProfissionalItem[];
  nicho?: string | null;
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getRankingStripeColor(position: number): FinanceiroStripeColor {
  if (position === 1) return "atencao";
  if (position === 2) return "info";
  if (position === 3) return "plano";
  return "info";
}

function getRankingStyle(position: number): React.CSSProperties {
  if (position === 1) {
    return {
      background: "color-mix(in srgb, var(--fin-medal-1) 18%, var(--surface))",
      color: "var(--fin-medal-1)",
      border: "1px solid color-mix(in srgb, var(--fin-medal-1) 35%, transparent)",
    };
  }
  if (position === 2) {
    return {
      background: "color-mix(in srgb, var(--fin-medal-2) 18%, var(--surface))",
      color: "var(--fin-medal-2)",
      border: "1px solid color-mix(in srgb, var(--fin-medal-2) 35%, transparent)",
    };
  }
  if (position === 3) {
    return {
      background: "color-mix(in srgb, var(--fin-medal-3) 18%, var(--surface))",
      color: "var(--fin-medal-3)",
      border: "1px solid color-mix(in srgb, var(--fin-medal-3) 35%, transparent)",
    };
  }

  return {
    background: "color-mix(in srgb, var(--concreto) 8%, var(--surface))",
    color: "var(--aco)",
    border: "1px solid color-mix(in srgb, var(--concreto) 15%, transparent)",
  };
}

function parseValor(valor: string): number {
  return Number(valor) || 0;
}

export function FinanceiroRankingTable({ ranking, nicho }: FinanceiroRankingTableProps) {
  const v = vocabDe(nicho);
  if (ranking.length === 0) {
    return (
      <div className={styles.emptyState}>
        <div className={styles.emptyStateIcon}>
          <Users className="h-6 w-6" strokeWidth={1.75} />
        </div>
        <p className="text-base text-aco">
          Nenhum atendimento ou receita por profissional no período.
        </p>
      </div>
    );
  }

  const receitaTotal = ranking.reduce(
    (acc, item) => acc + parseValor(item.receita),
    0,
  );

  return (
    <div className="space-y-3">
      {ranking.map((item, index) => {
        const position = index + 1;
        const receitaNum = parseValor(item.receita);
        const pctReceita =
          receitaTotal > 0 ? Math.round((receitaNum / receitaTotal) * 100) : 0;

        return (
          <div
            key={item.profissionalId}
            className={cn(styles.stripeCard, styles.rankingCard)}
            style={getFinanceiroStripeStyle(getRankingStripeColor(position))}
          >
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
              <div className="flex min-w-0 flex-1 items-start gap-3">
                <div
                  className={styles.rankingPosition}
                  style={getRankingStyle(position)}
                >
                  {position <= 3 ? (
                    <Trophy className="h-4 w-4" strokeWidth={2} />
                  ) : (
                    `#${position}`
                  )}
                </div>

                <span className={styles.avatar}>{getInitials(item.profissionalNome)}</span>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-base font-bold text-foreground">
                      {item.profissionalNome}
                    </p>
                    {item.percentualComissao !== null ? (
                      <span className="text-base text-aco">
                        {item.percentualComissao}% comissão
                      </span>
                    ) : null}
                    {item.comissaoLancada ? (
                      <span
                        className="inline-flex items-center rounded-full px-2.5 py-0.5 text-sm font-medium"
                        style={{
                          background:
                            "color-mix(in srgb, var(--fin-receita) 14%, var(--surface))",
                          color: "var(--fin-receita)",
                        }}
                      >
                        Comissão lançada
                      </span>
                    ) : (
                      <span
                        className="inline-flex items-center rounded-full px-2.5 py-0.5 text-sm font-medium"
                        style={{
                          background:
                            "color-mix(in srgb, var(--fin-atencao) 14%, var(--surface))",
                          color: "var(--fin-atencao)",
                        }}
                      >
                        Pendente
                      </span>
                    )}
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <Metrica label="Atendimentos" value={String(item.atendimentos)} />
                    <Metrica
                      label="Receita gerada"
                      value={formatarMoeda(item.receita)}
                      highlight="var(--fin-receita)"
                    />
                    <Metrica
                      label="Comissão"
                      value={formatarMoeda(item.valorComissao)}
                      highlight="var(--fin-atencao)"
                    />
                    <Metrica
                      label={`Líquido ${v.negocio}`}
                      value={formatarMoeda(item.valorLiquido)}
                    />
                  </div>

                  <div className="mt-3">
                    <div className="flex items-center justify-between gap-2 text-base text-aco">
                      <span className="inline-flex items-center gap-1.5">
                        <BarChart3 className="h-4 w-4" strokeWidth={1.75} />
                        Participação na receita
                      </span>
                      <span className="font-semibold text-foreground">{pctReceita}%</span>
                    </div>
                    <div className={cn(styles.progressBar, "mt-2")}>
                      <div
                        className={styles.progressFill}
                        style={{
                          width: `${pctReceita}%`,
                          background: "var(--fin-info)",
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Metrica({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string;
  highlight?: string;
}) {
  return (
    <div>
      <p className="text-base text-aco">{label}</p>
      <p
        className="mt-0.5 text-base font-semibold text-foreground"
        style={highlight ? { color: highlight } : undefined}
      >
        {value}
      </p>
    </div>
  );
}
