"use client";

import { formatarMoeda } from "@/lib/format";
import { KpiFaixa } from "@/components/ui/kpi-faixa";
import { Panel } from "@/components/ui/panel";
import {
  Receipt,
  TrendingDown,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";

type ResumoCardsProps = {
  receita: number;
  despesa: number;
  lucroLiquido: number;
  ticketMedio: number;
  totalComissoes: number;
  clientesAtendidos: number;
  receitaServicos: number;
  receitaProdutos: number;
  receitaPlanos: number;
  comparacaoReceita: { texto: string; positivo: boolean };
  comparacaoDespesa: { texto: string; positivo: boolean };
  comparacaoLucroLiquido: { texto: string; positivo: boolean };
};

function parseComparacao(texto: string) {
  const match = texto.match(/^([+-]?\d+)%\s+vs período anterior$/);
  if (!match) {
    return { variacao: texto, label: "" };
  }

  const raw = match[1];
  const num = Number(raw);
  const seta = num >= 0 ? "↑" : "↓";
  const valor = `${seta} ${Math.abs(num)}%`;

  return { variacao: valor, label: "vs período anterior" };
}

export function FinanceiroResumoCards({
  receita,
  despesa,
  lucroLiquido,
  ticketMedio,
  totalComissoes,
  clientesAtendidos,
  receitaServicos,
  receitaProdutos,
  receitaPlanos,
  comparacaoReceita,
  comparacaoDespesa,
  comparacaoLucroLiquido,
}: ResumoCardsProps) {
  const receitaTotalOrigens = receitaServicos + receitaProdutos + receitaPlanos;

  function pctDoTotal(valor: number) {
    if (receitaTotalOrigens <= 0) return "0%";
    return `${Math.round((valor / receitaTotalOrigens) * 100)}%`;
  }

  const variacao = (c: { texto: string }) => {
    const { variacao: v, label } = parseComparacao(c.texto);
    return label ? `${v} ${label}` : v;
  };

  return (
    <div className="space-y-6">
      <KpiFaixa
        itens={[
          {
            rotulo: "Receita total",
            valor: formatarMoeda(receita),
            apoio: variacao(comparacaoReceita),
            icone: <TrendingUp strokeWidth={1.75} />,
          },
          {
            rotulo: "Despesa total",
            valor: formatarMoeda(despesa),
            apoio: variacao(comparacaoDespesa),
            icone: <TrendingDown strokeWidth={1.75} />,
          },
          {
            rotulo: "Lucro líquido",
            valor: formatarMoeda(lucroLiquido),
            apoio: `${variacao(comparacaoLucroLiquido)} · receita − despesas`,
            icone: <Wallet strokeWidth={1.75} />,
          },
        ]}
      />

      <KpiFaixa
        itens={[
          {
            rotulo: "Ticket médio",
            valor: formatarMoeda(ticketMedio),
            apoio: "por atendimento",
            icone: <Receipt strokeWidth={1.75} />,
          },
          {
            rotulo: "Comissões",
            valor: formatarMoeda(totalComissoes),
            apoio: "incluídas na despesa total",
            icone: <Users strokeWidth={1.75} />,
          },
          {
            rotulo: "Clientes atendidos",
            valor: clientesAtendidos.toLocaleString("pt-BR"),
            apoio: "comparecimentos",
            icone: <Users strokeWidth={1.75} />,
          },
        ]}
      />

      <Panel title="De onde veio a receita" padded={false}>
        <div className="grid grid-cols-1 divide-y divide-border sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {(
            [
              ["Serviços", receitaServicos],
              ["Produtos", receitaProdutos],
              ["Planos", receitaPlanos],
            ] as const
          ).map(([label, valor]) => {
            const pct = pctDoTotal(valor);
            return (
              <div key={label} className="px-5 py-4">
                <p className="text-xs font-medium uppercase tracking-wide text-aco">{label}</p>
                <p className="mt-1.5 text-xl font-bold tabular-nums text-foreground">
                  {formatarMoeda(valor)}
                </p>
                <p className="mt-1 text-xs text-aco">{pct} do total</p>
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--foreground)_8%,transparent)]">
                  <div
                    className="h-full rounded-full bg-aco"
                    style={{ width: `${Number(pct.replace("%", "")) || 0}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </Panel>
    </div>
  );
}
