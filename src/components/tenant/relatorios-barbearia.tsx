"use client";

import { plural } from "@/lib/plural";
import { Button } from "@/components/ui/button";
import { ClienteAvatar } from "@/components/tenant/cliente-avatar";
import {
  buildBriefingPlataforma,
  buildClientesDestaque,
  buildEquipeInterpretacao,
  buildFechamentoExecutivo,
  buildFechamentoNarrativa,
  buildHeroInterpretacao,
  buildHeroResumoPeriodo,
  buildProfissionalDestaques,
  buildSaudacao,
  type ClienteDestaque,
  type FechamentoItem,
} from "@/components/tenant/relatorios-barbearia-narrativa";
import type { PremiumAccentContext } from "@/components/ui/premium-card";
import type { ClientesAnalise } from "@/lib/relatorios/barbearia-clientes-analise";
import type { ComparativoTemporal } from "@/lib/relatorios/barbearia-comparativo-shared";
import {
  formatComparativoAtendimentos,
  formatComparativoClientes,
  formatComparativoReceita,
  formatComparativoReceitaComplementar,
  type ComparativoInsightProsa,
} from "@/lib/relatorios/barbearia-comparativo-shared";
import type {
  PlanosAnalise,
  ProdutosAnalise,
} from "@/lib/relatorios/barbearia-produtos-planos-analise";
import { avatarColorFromNome } from "@/lib/avatar-color";
import { cn } from "@/lib/cn";
import { resolveTenantHrefFromBrowser } from "@/lib/tenant-href";
import { FileDown } from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { RelatoriosPremiumFrame } from "@/components/tenant/relatorios-premium-frame";
import { RelatoriosWelcomeExperience } from "@/components/tenant/relatorios-welcome-experience";
import {
  shouldShowRelatoriosWelcome,
  type RelatoriosWelcomeProgress,
} from "@/lib/relatorios-welcome-config";
import { vocabDe } from "@/lib/nicho-vocabulario";
import { toast } from "sonner";

type Profissional = { id: string; nome: string };

type RelatorioData = {
  unidadeTemHistorico: boolean;
  dataCriacaoUnidade: string | null;
  metricas: {
    totalAgendamentos: number;
    compareceu: number;
    cancelados: number;
    absenteismo: string;
    receitaTotal: number;
    ticketMedio: number;
    novosClientes: number;
    totalClientes: number;
    totalAvaliacoes: number;
    notaMedia: string | null;
  };
  evolucaoMensal: Array<{ mes: string; agendamentos: number; receita: number }>;
  statusDistribuicao: Array<{ nome: string; valor: number; cor: string }>;
  servicosRanking: Array<{ nome: string; total: number; receita: number }>;
  produtividadeProfissionais: Array<{
    nome: string;
    atendimentos: number;
    receita: number;
  }>;
  clientesAnalise: ClientesAnalise;
  produtosAnalise: ProdutosAnalise;
  planosAnalise: PlanosAnalise;
  comparativo: ComparativoTemporal;
};

type MetricTone = "neutral" | "success" | "danger" | "warning" | "gold" | "accent";

type ChapterKey =
  | "indicadores"
  | "servicos"
  | "profissionais"
  | "clientes"
  | "produtosPlanos"
  | "graficos";

const CHAPTER_META: Record<
  ChapterKey,
  { title: string; subtitle: string; context: PremiumAccentContext }
> = {
  indicadores: {
    title: "Indicadores principais",
    subtitle: "Métricas-chave do período, com hierarquia entre o essencial e o complementar.",
    context: "financeiro",
  },
  servicos: {
    title: "O que gerou dinheiro",
    subtitle: "Ranking por impacto no período, ordenado por receita gerada.",
    context: "servicos",
  },
  profissionais: {
    title: "Equipe e produtividade",
    subtitle: "Veja quem movimentou a operação no período.",
    context: "agenda",
  },
  clientes: {
    title: "Clientes e retenção",
    subtitle: "Comportamento, recorrência e sinais de relacionamento da sua base.",
    context: "clientes",
  },
  produtosPlanos: {
    title: "Produtos e planos",
    subtitle: "Vendas complementares e receita recorrente por assinatura.",
    context: "servicos",
  },
  graficos: {
    title: "Gráficos e tendências",
    subtitle: "Evolução temporal e distribuição operacional.",
    context: "financeiro",
  },
};

const PROF_AVATAR_PALETTE = [
  "var(--accent)",
  "var(--agenda-status-confirmado)",
  "var(--accent-clientes)",
  "color-mix(in srgb, var(--accent) 65%, var(--accent-servicos))",
] as const;

const SERVICO_AVATAR_PALETTE = [
  "var(--accent-servicos)",
  "color-mix(in srgb, var(--accent-servicos) 75%, var(--accent))",
  "color-mix(in srgb, var(--accent-servicos) 55%, var(--accent-clientes))",
  "var(--accent-cat-corte)",
] as const;

const MEDALS = ["🥇", "🥈", "🥉"] as const;

const CHART_AXIS_TICK = { fontSize: 12, fill: "var(--muted)" };
const CHART_GRID_STROKE = "color-mix(in srgb, var(--muted) 14%, transparent)";

const DONUT_COLOR_MAP: Record<string, string> = {
  Confirmado: "color-mix(in srgb, #22C55E 72%, var(--surface))",
  Compareceu: "color-mix(in srgb, var(--accent) 88%, var(--surface))",
  Cancelado: "color-mix(in srgb, #EF4444 70%, var(--surface))",
  Faltou: "color-mix(in srgb, #EF4444 45%, var(--muted))",
  Aguardando: "color-mix(in srgb, #D4A04E 75%, var(--surface))",
};

function softenDonutColors(
  data: Array<{ nome: string; valor: number; cor: string }>,
) {
  return data.map((entry) => ({
    ...entry,
    cor: DONUT_COLOR_MAP[entry.nome] ?? entry.cor,
  }));
}

function formatMoeda(v: number) {
  return `R$ ${v.toFixed(2).replace(".", ",")}`;
}

function formatData(iso: string) {
  if (!iso || iso === "—") return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("pt-BR");
}

function formatDataFiltro(iso: string) {
  const parts = iso.split("-");
  if (parts.length !== 3) return formatData(iso);
  const [y, m, d] = parts;
  return `${d}/${m}/${y}`;
}

function toLocalDateInput(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function pct(parte: number, total: number) {
  if (total <= 0) return "0,0";
  return ((parte / total) * 100).toFixed(1).replace(".", ",");
}

function pctNumber(parte: number, total: number) {
  if (total <= 0) return 0;
  return (parte / total) * 100;
}

function absenteismoTone(valor: string): MetricTone {
  const n = Number.parseFloat(valor);
  if (n >= 20) return "danger";
  if (n >= 10) return "warning";
  return "neutral";
}

function buildServicosInsight(
  ranking: Array<{ nome: string; total: number; receita: number }>,
  receitaTotal: number,
): string | null {
  if (ranking.length === 0) return null;

  const porReceita = [...ranking].sort((a, b) => b.receita - a.receita);
  const lider = porReceita[0];
  if (lider.receita <= 0) return null;

  const share = pct(lider.receita, receitaTotal);

  if (ranking.length === 1) {
    return `${lider.nome} concentrou a receita do período, com ${formatMoeda(lider.receita)} (${share}% do total).`;
  }

  const maisRealizado = [...ranking].sort((a, b) => b.total - a.total)[0];

  if (maisRealizado.nome !== lider.nome && maisRealizado.total > lider.total) {
    return `${lider.nome} liderou a receita com ${formatMoeda(lider.receita)} (${share}% do total), mesmo não sendo o mais realizado — ${maisRealizado.nome} teve mais atendimentos no período.`;
  }

  const atendimentosLabel =
    lider.total === 1 ? "1 atendimento" : `${lider.total} atendimentos`;

  return `${lider.nome} liderou receita e volume no período, com ${formatMoeda(lider.receita)} (${share}% do total) em ${atendimentosLabel}.`;
}

function buildClientesInsight(
  analise: ClientesAnalise,
  nicho?: string | null,
): string | null {
  const r = analise.resumo;
  const atendidos = r.clientesAtendidosNoPeriodo;
  const v = vocabDe(nicho);
  const c = v.cliente.toLowerCase();
  const cs = v.clientes.toLowerCase();

  if (atendidos === 0) {
    return `A operação ainda não registrou ${cs} atendidos neste recorte — a base começará a ganhar forma com os primeiros atendimentos.`;
  }

  if (r.clientesPerdidos > 0) {
    return `${r.clientesPerdidos} ${r.clientesPerdidos === 1 ? `${c} saiu` : `${cs} saíram`} da base no período, enquanto ${atendidos} ${atendidos === 1 ? "foi atendido" : "foram atendidos"} — vale olhar retenção com atenção.`;
  }

  const topGasto = analise.topGasto[0];
  if (topGasto && topGasto.totalGasto > 0) {
    return `${topGasto.nome} liderou o gasto no período, com ${formatMoeda(topGasto.totalGasto)} em ${topGasto.totalVisitas} ${topGasto.totalVisitas === 1 ? "visita" : "visitas"}.`;
  }

  if (r.clientesRecorrentes > 0 && r.clientesNovosNoPeriodo > 0) {
    return `${atendidos} ${cs} atendidos no período, com ${r.clientesRecorrentes} recorrentes e ${r.clientesNovosNoPeriodo} ${r.clientesNovosNoPeriodo === 1 ? "novo" : "novos"}.`;
  }

  if (r.clientesRecorrentes > 0) {
    return `${r.clientesRecorrentes} ${r.clientesRecorrentes === 1 ? `${c} recorrente` : `${cs} recorrentes`} entre ${atendidos} atendidos no período — a base volta.`;
  }

  if (r.clientesNovosNoPeriodo > 0) {
    return `${atendidos} ${atendidos === 1 ? `${c} atendido` : `${cs} atendidos`} no período, com ${r.clientesNovosNoPeriodo} ${r.clientesNovosNoPeriodo === 1 ? "entrada nova" : "entradas novas"}.`;
  }

  return `${atendidos} ${atendidos === 1 ? `${c} atendido` : `${cs} atendidos`} no período — a base segue mensurável.`;
}

function buildProdutosPlanosInsight(
  produtos: ProdutosAnalise,
  planos: PlanosAnalise,
): string | null {
  const temProdutos = produtos.receitaProdutos > 0 || produtos.totalVendas > 0;
  const temPlanos = planos.receitaPlanos > 0 || planos.totalAssinaturasAtivas > 0;

  if (!temProdutos && !temPlanos) {
    return "Produtos e planos ainda não somaram receita complementar neste período — há espaço para diversificar o faturamento.";
  }

  if (temProdutos && temPlanos) {
    const topProduto = produtos.topProdutos[0];
    const topPlano = planos.topPlanos[0];
    if (topProduto && topPlano) {
      return `Além dos serviços, ${topProduto.nome} puxou produtos com ${formatMoeda(topProduto.receita)} e ${topPlano.nome} concentrou ${formatMoeda(topPlano.receita)} em planos.`;
    }
    return `Receita complementar veio de produtos (${formatMoeda(produtos.receitaProdutos)}) e planos (${formatMoeda(planos.receitaPlanos)}).`;
  }

  if (temProdutos) {
    const top = produtos.topProdutos[0];
    if (top) {
      return `${top.nome} liderou vendas de produtos no período, com ${formatMoeda(top.receita)} em ${top.quantidade} ${top.quantidade === 1 ? "unidade" : "unidades"}.`;
    }
    return `Produtos geraram ${formatMoeda(produtos.receitaProdutos)} em ${produtos.totalVendas} ${produtos.totalVendas === 1 ? "venda" : "vendas"} no período.`;
  }

  const topPlano = planos.topPlanos[0];
  if (topPlano) {
    return `${topPlano.nome} concentra a receita de planos, com ${formatMoeda(topPlano.receita)} e ${topPlano.assinantes} ${topPlano.assinantes === 1 ? "assinante" : "assinantes"}.`;
  }

  return `${planos.totalAssinaturasAtivas} assinaturas ativas geraram ${formatMoeda(planos.receitaPlanos)} no período.`;
}

function buildGraficosInsight(
  metricas: RelatorioData["metricas"],
  statusDistribuicao: Array<{ nome: string; valor: number; cor: string }>,
  evolucaoMensal: Array<{ mes: string; agendamentos: number; receita: number }>,
): string | null {
  const totalStatus = statusDistribuicao.reduce((acc, item) => acc + item.valor, 0);

  if (totalStatus === 0 && metricas.compareceu === 0) {
    return "Ainda não há volume suficiente para ler tendências — os gráficos ganharão forma conforme a operação avançar.";
  }

  const dominante = [...statusDistribuicao].sort((a, b) => b.valor - a.valor)[0];

  if (evolucaoMensal.length < 3) {
    if (dominante && dominante.valor > 0) {
      return `Com histórico ainda curto, ${dominante.nome} concentra ${pct(dominante.valor, totalStatus)}% dos agendamentos mapeados no período.`;
    }
    return "O histórico mensal ainda é curto — a distribuição por status já ajuda a ler como a agenda se comportou.";
  }

  if (dominante && dominante.valor > 0) {
    const ultimoMes = evolucaoMensal[evolucaoMensal.length - 1];
    return `${dominante.nome} representa ${pct(dominante.valor, totalStatus)}% da distribuição; em ${ultimoMes.mes}, a operação registrou ${formatMoeda(ultimoMes.receita)} e ${ultimoMes.agendamentos} agendamentos.`;
  }

  return `A operação registrou ${metricas.compareceu} ${plural(metricas.compareceu, "atendimento realizado", "atendimentos realizados")} e receita de ${formatMoeda(metricas.receitaTotal)} no recorte.`;
}

function buildFechamentoInsight(
  metricas: RelatorioData["metricas"],
  fechamento: FechamentoItem[],
): string | null {
  if (metricas.compareceu === 0 && metricas.receitaTotal === 0) {
    return "Sem receita registrada no período — o resumo executivo ficará completo assim que os atendimentos começarem a entrar.";
  }

  const receita = fechamento.find((item) => item.label === "Receita do período");
  const servico = fechamento.find((item) => item.label === "Serviço destaque");
  const atencao = fechamento.find((item) => item.label === "Ponto de atenção");
  const receitaValor = receita?.value ?? formatMoeda(metricas.receitaTotal);

  if (servico && !servico.isFallback && atencao && !atencao.isFallback && atencao.tone !== "success") {
    return `Fechamento de ${receitaValor} com ${servico.value} em destaque — ${atencao.value.charAt(0).toLowerCase()}${atencao.value.slice(1)}.`;
  }

  if (servico && !servico.isFallback) {
    return `Período fechou em ${receitaValor}, com ${servico.value} como serviço de maior impacto.`;
  }

  return `Período fechou em ${receitaValor} com ${metricas.compareceu} ${metricas.compareceu === 1 ? "atendimento realizado" : "atendimentos realizados"}.`;
}

function servicoInitial(nome: string) {
  const trimmed = nome.trim();
  return trimmed ? trimmed.charAt(0).toUpperCase() : "?";
}

function profissionalInitial(nome: string) {
  const trimmed = nome.trim();
  return trimmed ? trimmed.charAt(0).toUpperCase() : "?";
}

function fechamentoToneClass(tone?: FechamentoItem["tone"]) {
  if (tone === "accent") return "relatorio-fechamento__value--accent";
  if (tone === "success") return "relatorio-fechamento__value--success";
  if (tone === "danger") return "relatorio-fechamento__value--danger";
  if (tone === "warning") return "relatorio-fechamento__value--warning";
  return "";
}

function RelatorioChapter({
  chapter,
  children,
}: {
  chapter: ChapterKey;
  children: ReactNode;
}) {
  const meta = CHAPTER_META[chapter];

  return (
    <section
      className="relatorio-chapter premium-data-shell"
      data-accent-context={meta.context}
      aria-labelledby={`relatorio-${chapter}`}
    >
      <header className="relatorio-chapter__header">
        <h2 id={`relatorio-${chapter}`} className="relatorio-chapter__title">
          {meta.title}
        </h2>
        <p className="relatorio-chapter__subtitle">{meta.subtitle}</p>
      </header>
      <div className="relatorio-chapter__body">{children}</div>
    </section>
  );
}

function RelatorioMetricCard({
  label,
  value,
  tone = "neutral",
  size = "primary",
}: {
  label: string;
  value: string | number;
  tone?: MetricTone;
  size?: "primary" | "secondary";
}) {
  const toneClass =
    tone === "neutral"
      ? ""
      : tone === "accent"
        ? "relatorio-metric-card__value--accent"
        : `relatorio-metric-card__value--${tone}`;

  return (
    <article
      className={`relatorio-metric-card relatorio-metric-card--${size}`.trim()}
    >
      <p className="relatorio-metric-card__label">{label}</p>
      <p className={`relatorio-metric-card__value ${toneClass}`.trim()}>{value}</p>
    </article>
  );
}

function RelatorioEmptyPremium({
  title,
  description,
}: {
  title: string;
  description?: string;
}) {
  return (
    <div className="relatorio-empty-premium">
      <p className="relatorio-empty-premium__title">{title}</p>
      {description ? (
        <p className="relatorio-empty-premium__desc">{description}</p>
      ) : null}
    </div>
  );
}

function RelatorioTableShell({
  context,
  children,
  emptyMessage,
  isEmpty,
}: {
  context: PremiumAccentContext;
  children: ReactNode;
  emptyMessage: string;
  isEmpty: boolean;
}) {
  if (isEmpty) {
    return (
      <div className="premium-data-shell" data-accent-context={context}>
        <RelatorioEmptyPremium title={emptyMessage} />
      </div>
    );
  }

  return (
    <div className="premium-data-shell" data-accent-context={context}>
      <div className="premium-table-shell">{children}</div>
    </div>
  );
}

function PctCell({ value, total }: { value: number; total: number }) {
  const num = pctNumber(value, total);
  return (
    <div className="relatorio-pct-cell">
      <span className="tabular-nums text-sm">{pct(value, total)}%</span>
      <div className="relatorio-pct-bar" aria-hidden>
        <div
          className="relatorio-pct-bar__fill"
          style={{ width: `${Math.min(100, num)}%` }}
        />
      </div>
    </div>
  );
}

function ServicoEntityCell({ nome }: { nome: string }) {
  return (
    <div className="relatorio-entity">
      <span
        className="relatorio-entity__avatar"
        style={{
          background: avatarColorFromNome(nome, SERVICO_AVATAR_PALETTE),
        }}
        aria-hidden
      >
        {servicoInitial(nome)}
      </span>
      <span className="relatorio-entity__name">{nome}</span>
    </div>
  );
}

function ProfissionalEntityCell({ nome }: { nome: string }) {
  return (
    <div className="relatorio-entity">
      <span
        className="relatorio-entity__avatar"
        style={{
          background: avatarColorFromNome(nome, PROF_AVATAR_PALETTE),
        }}
        aria-hidden
      >
        {profissionalInitial(nome)}
      </span>
      <span className="relatorio-entity__name">{nome}</span>
    </div>
  );
}

function ChartGradientDefs({
  id,
  horizontal = true,
}: {
  id: string;
  horizontal?: boolean;
}) {
  return (
    <defs>
      <linearGradient
        id={id}
        x1="0"
        y1="0"
        x2={horizontal ? "1" : "0"}
        y2={horizontal ? "0" : "1"}
      >
        <stop
          offset="0%"
          stopColor="var(--accent)"
          stopOpacity={0.42}
        />
        <stop
          offset="100%"
          stopColor="var(--accent)"
          stopOpacity={1}
        />
      </linearGradient>
    </defs>
  );
}

function RelatorioChartTooltip({
  active,
  payload,
  label,
  valueFormatter,
}: {
  active?: boolean;
  payload?: Array<{ name?: string; value?: number; color?: string }>;
  label?: string;
  valueFormatter?: (value: number, name?: string) => string;
}) {
  if (!active || !payload?.length) return null;

  return (
    <div className="relatorio-chart-tooltip">
      {label ? <p className="relatorio-chart-tooltip__label">{label}</p> : null}
      {payload.map((entry) => (
        <p key={`${entry.name}-${entry.value}`} className="relatorio-chart-tooltip__item">
          <span
            className="relatorio-chart-tooltip__dot"
            style={{ background: entry.color ?? "var(--accent)" }}
          />
          <span>
            {entry.name}:{" "}
            {valueFormatter
              ? valueFormatter(Number(entry.value ?? 0), entry.name)
              : entry.value}
          </span>
        </p>
      ))}
    </div>
  );
}

function RelatorioChartCard({
  title,
  context,
  children,
}: {
  title: string;
  context: PremiumAccentContext;
  children: ReactNode;
}) {
  return (
    <div className="relatorio-chart-card premium-data-shell" data-accent-context={context}>
      <p className="relatorio-chart-card__title">{title}</p>
      {children}
    </div>
  );
}

function ServicoRankingCard({
  servico,
  rank,
  receitaTotal,
}: {
  servico: { nome: string; total: number; receita: number };
  rank: number;
  receitaTotal: number;
}) {
  const share = pctNumber(servico.receita, receitaTotal);
  const ticket = servico.total > 0 ? servico.receita / servico.total : 0;

  return (
    <article className="relatorio-ranking-card relatorio-ranking-card--servico">
      <div className="relatorio-ranking-card__top">
        <span className="relatorio-ranking-card__position" aria-hidden>
          {rank < 3 ? MEDALS[rank] : `${rank + 1}º`}
        </span>
        <div className="relatorio-ranking-card__main">
          <p className="relatorio-ranking-card__nome">{servico.nome}</p>
          <p className="relatorio-ranking-card__share">
            {pct(servico.receita, receitaTotal)}% da receita · {servico.total}{" "}
            {servico.total === 1 ? "atendimento" : "atendimentos"}
          </p>
        </div>
        <div className="relatorio-ranking-card__value-block">
          <span className="relatorio-ranking-card__value relatorio-ranking-card__value--accent">
            {formatMoeda(servico.receita)}
          </span>
          <span className="relatorio-ranking-card__ticket">
            Ticket {formatMoeda(ticket)}
          </span>
        </div>
      </div>
      <div className="relatorio-ranking-bar relatorio-ranking-bar--premium" aria-hidden>
        <div
          className="relatorio-ranking-bar__fill relatorio-ranking-bar__fill--accent"
          style={{ width: `${Math.min(100, share)}%` }}
        />
      </div>
    </article>
  );
}

function ProfissionalRankingCard({
  prof,
  receitaTotal,
  badge,
}: {
  prof: { nome: string; atendimentos: number; receita: number };
  receitaTotal: number;
  badge?: "Maior receita" | "Maior ticket" | null;
}) {
  const share = pctNumber(prof.receita, receitaTotal);
  const ticket = prof.atendimentos > 0 ? prof.receita / prof.atendimentos : 0;

  return (
    <article className="relatorio-ranking-card relatorio-ranking-card--prof">
      <div className="relatorio-ranking-card__top">
        <div className="relatorio-ranking-card__main">
          <ProfissionalEntityCell nome={prof.nome} />
          {badge ? (
            <span className="relatorio-ranking-card__badge">{badge}</span>
          ) : null}
        </div>
        <div className="relatorio-ranking-card__value-block">
          <span className="relatorio-ranking-card__value">{formatMoeda(prof.receita)}</span>
          <span className="relatorio-ranking-card__ticket">
            Ticket {formatMoeda(ticket)}
          </span>
        </div>
      </div>
      <div className="relatorio-ranking-card__meta relatorio-ranking-card__meta--prof">
        <span>{prof.atendimentos} {plural(prof.atendimentos, "atendimento", "atendimentos")}</span>
        <span>{pct(prof.receita, receitaTotal)}% da receita</span>
      </div>
      <div className="relatorio-ranking-bar relatorio-ranking-bar--premium" aria-hidden>
        <div
          className="relatorio-ranking-bar__fill"
          style={{ width: `${Math.min(100, share)}%` }}
        />
      </div>
    </article>
  );
}

function ClienteRelacionamentoCard({ cliente }: { cliente: ClienteDestaque }) {
  return (
    <article className="relatorio-cliente-card relatorio-cliente-card--relacionamento">
      <div className="relatorio-cliente-card__header">
        <ClienteAvatar nome={cliente.nome} size="sm" />
        <div className="relatorio-cliente-card__header-copy">
          <span className="relatorio-cliente-card__nome">{cliente.nome}</span>
          {cliente.tags.length > 0 ? (
            <div className="relatorio-cliente-card__tags">
              {cliente.tags.map((tag) => (
                <span key={tag} className="relatorio-chip relatorio-chip--subtle">
                  {tag}
                </span>
              ))}
            </div>
          ) : null}
        </div>
      </div>
      <p className="relatorio-cliente-card__receita">{formatMoeda(cliente.totalGasto)}</p>
      <div className="relatorio-cliente-card__meta relatorio-cliente-card__meta--row">
        <span>{cliente.totalVisitas} {plural(cliente.totalVisitas, "visita", "visitas")}</span>
        <span>Ticket médio {formatMoeda(cliente.ticketMedio)}</span>
        <span>Última visita {formatData(cliente.ultimaVisita)}</span>
      </div>
    </article>
  );
}

function StatusDonutChart({
  data,
}: {
  data: Array<{ nome: string; valor: number; cor: string }>;
}) {
  const total = data.reduce((acc, item) => acc + item.valor, 0);

  if (total === 0) {
    return (
      <RelatorioEmptyPremium title="Sem dados de status no período." />
    );
  }

  return (
    <div className="relatorio-donut-wrap">
      <ResponsiveContainer width="100%" height={280}>
        <PieChart>
          <Pie
            data={data}
            dataKey="valor"
            nameKey="nome"
            cx="50%"
            cy="50%"
            innerRadius={72}
            outerRadius={108}
            paddingAngle={2}
            stroke="none"
          >
            {data.map((entry, i) => (
              <Cell
                key={i}
                fill={entry.cor}
                fillOpacity={0.85}
              />
            ))}
          </Pie>
          <Tooltip content={<RelatorioChartTooltip />} />
        </PieChart>
      </ResponsiveContainer>
      <div className="relatorio-donut-center">
        <span className="relatorio-donut-center__value">{total}</span>
        <span className="relatorio-donut-center__label">Agendamentos</span>
      </div>
      <div className="relatorio-chart-legend">
        {data.map((entry) => (
          <span key={entry.nome} className="relatorio-chart-legend__item">
            <span
              className="relatorio-chart-legend__dot"
              style={{ background: entry.cor }}
            />
            {entry.nome} ({pct(entry.valor, total)}%)
          </span>
        ))}
      </div>
    </div>
  );
}

function highlightBriefingText(text: string) {
  const highlightPattern =
    /^(R\$\s[\d.,]+|\d{1,2}\/\d{2}(?:\/\d{2,4})?|\d+[,.]\d+\/5)$/;
  const splitPattern =
    /(R\$\s[\d.,]+|\d{1,2}\/\d{2}(?:\/\d{2,4})?|\d+[,.]\d+\/5)/g;
  const parts = text.split(splitPattern);

  return parts.map((part, index) => {
    if (!part) return null;
    if (highlightPattern.test(part)) {
      return (
        <mark key={`${part}-${index}`} className="relatorio-briefing__highlight">
          {part}
        </mark>
      );
    }
    return <span key={`${part}-${index}`}>{part}</span>;
  });
}

function renderInsightWithComparativo(
  base: string,
  comparativo?: ComparativoInsightProsa | null,
) {
  return (
    <>
      {highlightBriefingText(base)}
      {comparativo ? (
        <>
          {" "}
          <span
            className={`relatorio-chapter__insight-delta relatorio-chapter__insight-delta--${comparativo.tone}`}
          >
            {comparativo.texto}
          </span>
        </>
      ) : null}
    </>
  );
}

type RelatoriosBarbeariaProps = {
  profissionais: Profissional[];
  negocioNome?: string | null;
  welcomeProgress: RelatoriosWelcomeProgress;
  nicho?: string | null;
  /** Barbearia vinda do diagnóstico: nunca mostra a jornada de boas-vindas. */
  semWelcome?: boolean;
};

export function RelatoriosBarbearia({
  profissionais,
  negocioNome,
  welcomeProgress,
  nicho,
  semWelcome = false,
}: RelatoriosBarbeariaProps) {
  const servicosGradId = "relatorio-grad-servicos-qtd";
  const receitaServGradId = "relatorio-grad-servicos-receita";

  const hoje = new Date();
  const hojeIso = toLocalDateInput(hoje);
  const primeiroDia = toLocalDateInput(
    new Date(hoje.getFullYear(), hoje.getMonth(), 1),
  );

  const [dataInicio, setDataInicio] = useState(primeiroDia);
  const [dataFim, setDataFim] = useState(hojeIso);
  const [profissionalId, setProfissionalId] = useState("");
  const [data, setData] = useState<RelatorioData | null>(null);
  const [loading, setLoading] = useState(true);

  const carregar = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ dataInicio, dataFim });
      if (profissionalId) params.set("profissionalId", profissionalId);
      const res = await fetch(`/api/tenant/relatorios/barbearia?${params}`);
      if (!res.ok) throw new Error();
      setData(await res.json());
    } catch {
      toast.error("Erro ao carregar relatório.");
    }
    setLoading(false);
  }, [dataInicio, dataFim, profissionalId]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const minDataInicio = data?.dataCriacaoUnidade ?? undefined;

  useEffect(() => {
    if (!minDataInicio) return;
    if (dataInicio < minDataInicio) setDataInicio(minDataInicio);
    if (dataFim > hojeIso) setDataFim(hojeIso);
    if (dataFim < minDataInicio) setDataFim(minDataInicio);
  }, [minDataInicio, dataInicio, dataFim, hojeIso]);

  const verPeriodoCompleto = useCallback(() => {
    setDataInicio(minDataInicio ?? primeiroDia);
    setDataFim(hojeIso);
  }, [minDataInicio, primeiroDia, hojeIso]);

  const saudacao = buildSaudacao();
  const dataNarrativa = data ? { ...data, nicho } : null;
  const briefing = dataNarrativa
    ? buildBriefingPlataforma(dataNarrativa, dataInicio, dataFim)
    : null;
  const heroResumoPeriodo = buildHeroResumoPeriodo(dataInicio, dataFim, negocioNome);
  const heroInterpretacao = dataNarrativa
    ? buildHeroInterpretacao(dataNarrativa)
    : "";
  const equipeInterpretacao = data ? buildEquipeInterpretacao(data) : null;
  const profDestaques = data ? buildProfissionalDestaques(data.produtividadeProfissionais) : null;
  const clientesDestaque = data ? buildClientesDestaque(data.clientesAnalise) : null;
  const fechamento = dataNarrativa ? buildFechamentoExecutivo(dataNarrativa) : [];
  const fechamentoNarrativa = dataNarrativa
    ? buildFechamentoNarrativa(dataNarrativa)
    : "";
  const evolucaoInsuficiente = (data?.evolucaoMensal.length ?? 0) < 3;
  const servicosPorReceita = useMemo(
    () =>
      data
        ? [...data.servicosRanking].sort((a, b) => b.receita - a.receita)
        : [],
    [data],
  );
  const servicosInsight = useMemo(
    () =>
      data && data.servicosRanking.length > 0
        ? buildServicosInsight(data.servicosRanking, data.metricas.receitaTotal)
        : null,
    [data],
  );
  const clientesInsight = useMemo(
    () => (data ? buildClientesInsight(data.clientesAnalise, nicho) : null),
    [data, nicho],
  );
  const produtosPlanosInsight = useMemo(
    () =>
      data
        ? buildProdutosPlanosInsight(data.produtosAnalise, data.planosAnalise)
        : null,
    [data],
  );
  const graficosInsight = useMemo(
    () =>
      data
        ? buildGraficosInsight(
            data.metricas,
            data.statusDistribuicao,
            data.evolucaoMensal,
          )
        : null,
    [data],
  );
  const fechamentoInsight = useMemo(
    () => (data ? buildFechamentoInsight(data.metricas, fechamento) : null),
    [data, fechamento],
  );
  const comparativoProsa = useMemo(() => {
    if (!data?.comparativo?.valido) return null;
    const { deltas } = data.comparativo;
    return {
      receita: formatComparativoReceita(deltas.receita),
      atendimentos: formatComparativoAtendimentos(deltas.atendimentos),
      clientes: formatComparativoClientes(deltas.clientesAtendidos),
      receitaComplementar: formatComparativoReceitaComplementar(
        deltas.receitaComplementar,
      ),
    };
  }, [data]);
  const statusDonutData = useMemo(
    () => (data ? softenDonutColors(data.statusDistribuicao) : []),
    [data],
  );

  const printHref = useMemo(() => {
    const params = new URLSearchParams();
    if (dataInicio) params.set("de", dataInicio);
    if (dataFim) params.set("ate", dataFim);
    if (profissionalId) params.set("profissionalId", profissionalId);
    return resolveTenantHrefFromBrowser(`/relatorios/print?${params}`);
  }, [dataInicio, dataFim, profissionalId]);

  const showWelcomeExperience =
    !semWelcome && data !== null && !data.unidadeTemHistorico;
  const periodoSemDados =
    data !== null &&
    (data.unidadeTemHistorico || semWelcome) &&
    shouldShowRelatoriosWelcome(data.metricas);

  return (
    <RelatoriosPremiumFrame>
      <div className="relatorio-shell">
      {!showWelcomeExperience ? (
        <div className="relatorio-toolbar">
          <div className="relatorio-toolbar__inner premium-data-shell" data-accent-context="financeiro">
            <div className="relatorio-toolbar__grid">
              <div className="relatorio-toolbar__field">
                <label className="relatorio-toolbar__label" htmlFor="relatorio-inicio">
                  Data início
                </label>
                <input
                  id="relatorio-inicio"
                  type="date"
                  value={dataInicio}
                  min={minDataInicio}
                  onChange={(e) => setDataInicio(e.target.value)}
                  className="relatorio-toolbar__input"
                />
              </div>
              <div className="relatorio-toolbar__field">
                <label className="relatorio-toolbar__label" htmlFor="relatorio-fim">
                  Data fim
                </label>
                <input
                  id="relatorio-fim"
                  type="date"
                  value={dataFim}
                  max={hojeIso}
                  onChange={(e) => setDataFim(e.target.value)}
                  className="relatorio-toolbar__input"
                />
              </div>
              <div className="relatorio-toolbar__field">
                <label className="relatorio-toolbar__label" htmlFor="relatorio-prof">
                  Profissional
                </label>
                <select
                  id="relatorio-prof"
                  value={profissionalId}
                  onChange={(e) => setProfissionalId(e.target.value)}
                  className="relatorio-toolbar__input"
                >
                  <option value="">Todos</option>
                  {profissionais.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nome}
                    </option>
                  ))}
                </select>
              </div>
              <div className="relatorio-toolbar__actions">
                <Button
                  type="button"
                  onClick={carregar}
                  disabled={loading}
                  className="relatorio-toolbar__btn"
                >
                  {loading ? "Carregando..." : "Aplicar filtros"}
                </Button>
                <a
                  href={printHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(
                    "relatorio-toolbar__btn",
                    "inline-flex items-center justify-center gap-2 rounded-xl border border-concreto/10 bg-surface text-sm font-medium tracking-wide text-foreground transition-all duration-200 hover:border-concreto/15 hover:bg-concreto/[0.03]",
                  )}
                >
                  <FileDown className="h-4 w-4 shrink-0" aria-hidden />
                  Exportar PDF
                </a>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {loading ? (
        <div className="relatorio-loading">Carregando dados...</div>
      ) : null}

      {data && !loading && showWelcomeExperience ? (
        <RelatoriosWelcomeExperience
          negocioNome={negocioNome}
          progress={welcomeProgress}
          nicho={nicho}
        />
      ) : null}

      {data && !loading && periodoSemDados ? (
        <div className="relatorio-periodo-vazio">
          <RelatorioEmptyPremium
            title={`Nenhum movimento entre ${formatDataFiltro(dataInicio)} e ${formatDataFiltro(dataFim)}.`}
          />
          <Button
            type="button"
            onClick={verPeriodoCompleto}
            className="relatorio-toolbar__btn"
          >
            Ver período completo
          </Button>
        </div>
      ) : null}

      {data && !loading && !showWelcomeExperience && !periodoSemDados ? (
        <>
          <section className="relatorio-hero-premium" aria-label="Abertura executiva do relatório">
            <div className="relatorio-hero-premium__glow" aria-hidden />

            <div className="relatorio-hero-premium__content">
              <p className="relatorio-hero-premium__saudacao">{saudacao}</p>
              <p className="relatorio-hero-premium__periodo">{heroResumoPeriodo}</p>
              <p className="relatorio-hero-premium__valor">
                {formatMoeda(data.metricas.receitaTotal)}
              </p>
              <p className="relatorio-hero-premium__satelites-inline">
                {data.metricas.compareceu}{" "}
                {data.metricas.compareceu === 1
                  ? "atendimento realizado"
                  : "atendimentos realizados"}
                {" · Ticket médio "}
                {formatMoeda(data.metricas.ticketMedio)}
                {" · "}
                {data.clientesAnalise.resumo.clientesAtendidosNoPeriodo}{" "}
                {data.clientesAnalise.resumo.clientesAtendidosNoPeriodo === 1
                  ? `${vocabDe(nicho).cliente.toLowerCase()} atendido`
                  : `${vocabDe(nicho).clientes.toLowerCase()} atendidos`}
              </p>
              {heroInterpretacao ? (
                <p className="relatorio-hero-premium__insight">{heroInterpretacao}</p>
              ) : null}
            </div>
          </section>

          <section className="relatorio-briefing" aria-labelledby="relatorio-briefing-titulo">
            <div className="relatorio-briefing__glow" aria-hidden />
            <div className="relatorio-briefing__header">
              <div className="relatorio-briefing__brand">
                <span className="relatorio-briefing__sigil" aria-hidden>
                  K
                </span>
                <h2 id="relatorio-briefing-titulo" className="relatorio-briefing__title">
                  Briefing da Vellum IA
                </h2>
              </div>
              <span className="relatorio-briefing__badge">Inteligência operacional</span>
            </div>
            <div className="relatorio-briefing__narrativa">
              {briefing?.paragraphs.map((paragrafo) => (
                <p key={paragrafo} className="relatorio-briefing__paragraph">
                  {highlightBriefingText(paragrafo)}
                </p>
              ))}
            </div>
            {briefing && briefing.chips.length > 0 ? (
              <div className="relatorio-briefing__chips">
                {briefing.chips.map((chip) => (
                  <span key={chip} className="relatorio-chip">
                    {chip}
                  </span>
                ))}
              </div>
            ) : null}
          </section>

          <RelatorioChapter chapter="indicadores">
            <div className="relatorio-kpi-primary">
              <RelatorioMetricCard
                label="Receita total"
                value={formatMoeda(data.metricas.receitaTotal)}
                tone="accent"
                size="primary"
              />
              <RelatorioMetricCard
                label="Atendimentos realizados"
                value={data.metricas.compareceu}
                size="primary"
              />
              <RelatorioMetricCard
                label="Ticket médio"
                value={formatMoeda(data.metricas.ticketMedio)}
                size="primary"
              />
            </div>
            <div className="relatorio-kpi-secondary">
              <RelatorioMetricCard
                label="Total agendamentos"
                value={data.metricas.totalAgendamentos}
                size="secondary"
              />
              <RelatorioMetricCard
                label="Cancelados"
                value={data.metricas.cancelados}
                tone={data.metricas.cancelados > 0 ? "danger" : "neutral"}
                size="secondary"
              />
              <RelatorioMetricCard
                label="Absenteísmo"
                value={`${data.metricas.absenteismo}%`}
                tone={absenteismoTone(data.metricas.absenteismo)}
                size="secondary"
              />
              <RelatorioMetricCard
                label="Novos clientes"
                value={data.metricas.novosClientes}
                size="secondary"
              />
              <RelatorioMetricCard
                label="Total de clientes"
                value={data.metricas.totalClientes}
                size="secondary"
              />
              <RelatorioMetricCard
                label="Avaliações"
                value={data.metricas.totalAvaliacoes}
                size="secondary"
              />
              <RelatorioMetricCard
                label="Nota média"
                value={
                  data.metricas.notaMedia
                    ? `${data.metricas.notaMedia}/5`
                    : "—"
                }
                tone={data.metricas.notaMedia ? "gold" : "neutral"}
                size="secondary"
              />
            </div>
          </RelatorioChapter>

          <RelatorioChapter chapter="servicos">
            {data.servicosRanking.length === 0 ? (
              <RelatorioEmptyPremium title="Nenhum serviço registrado no período." />
            ) : (
              <>
                {servicosInsight ? (
                  <p className="relatorio-briefing__paragraph relatorio-chapter__insight">
                    {renderInsightWithComparativo(
                      servicosInsight,
                      comparativoProsa?.receita,
                    )}
                  </p>
                ) : null}
                <div className="relatorio-ranking-list">
                  {servicosPorReceita.map((s, i) => (
                    <ServicoRankingCard
                      key={s.nome}
                      servico={s}
                      rank={i}
                      receitaTotal={data.metricas.receitaTotal}
                    />
                  ))}
                </div>

                {servicosPorReceita.length > 2 ? (
                  <details className="relatorio-table-secondary">
                    <summary>Ver tabela detalhada de serviços</summary>
                    <RelatorioTableShell
                      context="servicos"
                      isEmpty={false}
                      emptyMessage=""
                    >
                      <table className="premium-table relatorio-table">
                        <thead>
                          <tr>
                            <th>Serviço</th>
                            <th className="text-right">Atendimentos</th>
                            <th className="text-right">Receita</th>
                            <th className="text-right">% do total</th>
                            <th className="text-right">Ticket médio</th>
                          </tr>
                        </thead>
                        <tbody>
                          {servicosPorReceita.map((s) => (
                            <tr key={s.nome}>
                              <td>
                                <ServicoEntityCell nome={s.nome} />
                              </td>
                              <td className="text-right tabular-nums">{s.total}</td>
                              <td className="text-right tabular-nums">
                                {formatMoeda(s.receita)}
                              </td>
                              <td className="text-right">
                                <PctCell
                                  value={s.receita}
                                  total={data.metricas.receitaTotal}
                                />
                              </td>
                              <td className="text-right tabular-nums">
                                {formatMoeda(s.total > 0 ? s.receita / s.total : 0)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </RelatorioTableShell>
                  </details>
                ) : null}

                <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                  <RelatorioChartCard title="Serviços mais realizados" context="servicos">
                    <ResponsiveContainer width="100%" height={260}>
                      <BarChart data={data.servicosRanking} layout="vertical">
                        <ChartGradientDefs id={servicosGradId} />
                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke={CHART_GRID_STROKE}
                          horizontal={false}
                        />
                        <XAxis type="number" tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} />
                        <YAxis
                          type="category"
                          dataKey="nome"
                          width={120}
                          tick={{ ...CHART_AXIS_TICK, fontSize: 11 }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip
                          cursor={{ fill: "color-mix(in srgb, var(--muted) 6%, transparent)" }}
                          content={<RelatorioChartTooltip />}
                        />
                        <Bar
                          dataKey="total"
                          name="Atendimentos"
                          fill={`url(#${servicosGradId})`}
                          radius={[0, 6, 6, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </RelatorioChartCard>

                  <RelatorioChartCard title="Receita por serviço" context="servicos">
                    <ResponsiveContainer width="100%" height={260}>
                      <BarChart data={data.servicosRanking} layout="vertical">
                        <ChartGradientDefs id={receitaServGradId} />
                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke={CHART_GRID_STROKE}
                          horizontal={false}
                        />
                        <XAxis type="number" tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} />
                        <YAxis
                          type="category"
                          dataKey="nome"
                          width={120}
                          tick={{ ...CHART_AXIS_TICK, fontSize: 11 }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip
                          cursor={{ fill: "color-mix(in srgb, var(--muted) 6%, transparent)" }}
                          content={
                            <RelatorioChartTooltip
                              valueFormatter={(v) => formatMoeda(v)}
                            />
                          }
                        />
                        <Bar
                          dataKey="receita"
                          name="Receita"
                          fill={`url(#${receitaServGradId})`}
                          radius={[0, 6, 6, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </RelatorioChartCard>
                </div>
              </>
            )}
          </RelatorioChapter>

          <RelatorioChapter chapter="profissionais">
            {data.produtividadeProfissionais.length === 0 ? (
              <RelatorioEmptyPremium title="Nenhum atendimento registrado para a equipe no período." />
            ) : (
              <>
                {equipeInterpretacao ? (
                  <p className="relatorio-briefing__paragraph relatorio-chapter__insight">
                    {renderInsightWithComparativo(
                      equipeInterpretacao,
                      comparativoProsa?.atendimentos,
                    )}
                  </p>
                ) : null}
                <div className="relatorio-ranking-list">
                  {data.produtividadeProfissionais.map((p) => {
                    let badge: "Maior receita" | "Maior ticket" | null = null;
                    if (profDestaques?.maiorReceita === p.nome) badge = "Maior receita";
                    else if (profDestaques?.maiorTicket === p.nome) badge = "Maior ticket";
                    return (
                      <ProfissionalRankingCard
                        key={p.nome}
                        prof={p}
                        receitaTotal={data.metricas.receitaTotal}
                        badge={badge}
                      />
                    );
                  })}
                </div>

                <details className="relatorio-table-secondary">
                  <summary>Ver tabela detalhada da equipe</summary>
                  <RelatorioTableShell
                    context="agenda"
                    isEmpty={false}
                    emptyMessage=""
                  >
                    <table className="premium-table relatorio-table">
                      <thead>
                        <tr>
                          <th>Profissional</th>
                          <th className="text-right">Atendimentos</th>
                          <th className="text-right">Receita gerada</th>
                          <th className="text-right">Ticket médio</th>
                          <th className="text-right">% do total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.produtividadeProfissionais.map((p) => (
                          <tr key={p.nome}>
                            <td>
                              <ProfissionalEntityCell nome={p.nome} />
                            </td>
                            <td className="text-right tabular-nums">{p.atendimentos}</td>
                            <td className="text-right tabular-nums">
                              {formatMoeda(p.receita)}
                            </td>
                            <td className="text-right tabular-nums">
                              {formatMoeda(
                                p.atendimentos > 0 ? p.receita / p.atendimentos : 0,
                              )}
                            </td>
                            <td className="text-right">
                              <PctCell
                                value={p.receita}
                                total={data.metricas.receitaTotal}
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </RelatorioTableShell>
                </details>
              </>
            )}
          </RelatorioChapter>

          <RelatorioChapter chapter="clientes">
            {clientesInsight ? (
              <p className="relatorio-briefing__paragraph relatorio-chapter__insight">
                {renderInsightWithComparativo(
                  clientesInsight,
                  comparativoProsa?.clientes,
                )}
              </p>
            ) : null}
            <div className="relatorio-cliente-kpis">
              <RelatorioMetricCard
                label="Atendidos"
                value={data.clientesAnalise.resumo.clientesAtendidosNoPeriodo}
                size="secondary"
              />
              <RelatorioMetricCard
                label="Novos"
                value={data.clientesAnalise.resumo.clientesNovosNoPeriodo}
                size="secondary"
              />
              <RelatorioMetricCard
                label="Recorrentes"
                value={data.clientesAnalise.resumo.clientesRecorrentes}
                tone="success"
                size="secondary"
              />
              <RelatorioMetricCard
                label="Em risco"
                value={data.clientesAnalise.resumo.clientesEmRisco}
                tone={
                  data.clientesAnalise.resumo.clientesEmRisco > 0
                    ? "warning"
                    : "neutral"
                }
                size="secondary"
              />
              <RelatorioMetricCard
                label="Perdidos"
                value={data.clientesAnalise.resumo.clientesPerdidos}
                tone={
                  data.clientesAnalise.resumo.clientesPerdidos > 0
                    ? "danger"
                    : "neutral"
                }
                size="secondary"
              />
            </div>

            <div className="space-y-8">
              {clientesDestaque && clientesDestaque.clientes.length > 0 ? (
                <div>
                  <h3 className="relatorio-subsection-title">
                    {clientesDestaque.merged ? "Clientes destaque" : "Relacionamento em destaque"}
                  </h3>
                  <div className="relatorio-cliente-cards">
                    {clientesDestaque.clientes.map((c) => (
                      <ClienteRelacionamentoCard
                        key={`${c.nome}-${c.ultimaVisita}`}
                        cliente={c}
                      />
                    ))}
                  </div>
                  <details className="relatorio-table-secondary mt-4">
                    <summary>Ver tabelas detalhadas de clientes</summary>
                    {data.clientesAnalise.topFrequencia.length > 0 ? (
                      <RelatorioTableShell context="clientes" isEmpty={false} emptyMessage="">
                        <p className="relatorio-table-secondary__caption">Por frequência</p>
                        <table className="premium-table relatorio-table">
                          <thead>
                            <tr>
                              <th>Cliente</th>
                              <th className="text-right">Visitas</th>
                              <th className="text-right">Última visita</th>
                              <th className="text-right">Total gasto</th>
                              <th className="text-right">Ticket médio</th>
                              <th className="text-right">Freq. média (dias)</th>
                            </tr>
                          </thead>
                          <tbody>
                            {data.clientesAnalise.topFrequencia.map((c) => (
                              <tr key={`${c.nome}-${c.ultimaVisita}`}>
                                <td>
                                  <div className="relatorio-entity">
                                    <ClienteAvatar nome={c.nome} size="sm" />
                                    <span className="relatorio-entity__name">{c.nome}</span>
                                  </div>
                                </td>
                                <td className="text-right tabular-nums">{c.totalVisitas}</td>
                                <td className="text-right tabular-nums">
                                  {formatData(c.ultimaVisita)}
                                </td>
                                <td className="text-right tabular-nums">
                                  {formatMoeda(c.totalGasto)}
                                </td>
                                <td className="text-right tabular-nums">
                                  {formatMoeda(c.ticketMedio)}
                                </td>
                                <td className="text-right tabular-nums">
                                  {c.frequenciaMediaDias}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </RelatorioTableShell>
                    ) : null}
                    {data.clientesAnalise.topGasto.length > 0 ? (
                      <RelatorioTableShell context="clientes" isEmpty={false} emptyMessage="">
                        <p className="relatorio-table-secondary__caption">Por gasto</p>
                        <table className="premium-table relatorio-table">
                          <thead>
                            <tr>
                              <th>Cliente</th>
                              <th className="text-right">Total gasto</th>
                              <th className="text-right">Visitas</th>
                              <th className="text-right">Última visita</th>
                              <th className="text-right">Ticket médio</th>
                            </tr>
                          </thead>
                          <tbody>
                            {data.clientesAnalise.topGasto.map((c) => (
                              <tr key={`${c.nome}-gasto`}>
                                <td>
                                  <div className="relatorio-entity">
                                    <ClienteAvatar nome={c.nome} size="sm" />
                                    <span className="relatorio-entity__name">{c.nome}</span>
                                  </div>
                                </td>
                                <td className="text-right tabular-nums">
                                  {formatMoeda(c.totalGasto)}
                                </td>
                                <td className="text-right tabular-nums">{c.totalVisitas}</td>
                                <td className="text-right tabular-nums">
                                  {formatData(c.ultimaVisita)}
                                </td>
                                <td className="text-right tabular-nums">
                                  {formatMoeda(c.ticketMedio)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </RelatorioTableShell>
                    ) : null}
                  </details>
                </div>
              ) : (
                <>
                  <div>
                    <h3 className="relatorio-subsection-title">Maior frequência</h3>
                    <RelatorioEmptyPremium title="Sem clientes com visitas recorrentes no período." />
                  </div>
                  <div>
                    <h3 className="relatorio-subsection-title">Maior gasto</h3>
                    <RelatorioEmptyPremium title="Sem dados de gasto no período." />
                  </div>
                </>
              )}

              <div>
                <h3 className="relatorio-subsection-title">Clientes sumidos (31–90 dias)</h3>
                {data.clientesAnalise.sumidos.length === 0 ? (
                  <RelatorioEmptyPremium
                    title="Nenhum cliente sumido neste período."
                    description="Sua base está estável."
                  />
                ) : (
                  <>
                    <div className="relatorio-cliente-cards">
                      {data.clientesAnalise.sumidos.slice(0, 6).map((c) => (
                        <article key={`${c.nome}-sumido`} className="relatorio-cliente-card">
                          <div className="relatorio-cliente-card__header">
                            <ClienteAvatar nome={c.nome} size="sm" />
                            <span className="relatorio-cliente-card__nome">{c.nome}</span>
                          </div>
                          <div className="relatorio-cliente-card__meta mt-3">
                            <span>Última visita {formatData(c.ultimaVisita)}</span>
                            <span>{c.diasSemVisitar} {plural(c.diasSemVisitar, "dia", "dias")} sem visitar</span>
                            <span>
                              {c.totalVisitasHistorico}{" "}
                              {plural(c.totalVisitasHistorico, "visita", "visitas")} ·{" "}
                              {formatMoeda(c.totalGastoHistorico)} histórico
                            </span>
                          </div>
                        </article>
                      ))}
                    </div>
                    <details className="relatorio-table-secondary mt-4">
                      <summary>Ver tabela de clientes sumidos</summary>
                      <RelatorioTableShell context="clientes" isEmpty={false} emptyMessage="">
                        <table className="premium-table relatorio-table">
                          <thead>
                            <tr>
                              <th>Cliente</th>
                              <th className="text-right">Última visita</th>
                              <th className="text-right">Dias sem visitar</th>
                              <th className="text-right">Visitas (hist.)</th>
                              <th className="text-right">Gasto (hist.)</th>
                            </tr>
                          </thead>
                          <tbody>
                            {data.clientesAnalise.sumidos.map((c) => (
                              <tr key={`${c.nome}-sumido`}>
                                <td>
                                  <div className="relatorio-entity">
                                    <ClienteAvatar nome={c.nome} size="sm" />
                                    <span className="relatorio-entity__name">{c.nome}</span>
                                  </div>
                                </td>
                                <td className="text-right tabular-nums">
                                  {formatData(c.ultimaVisita)}
                                </td>
                                <td className="text-right tabular-nums">{c.diasSemVisitar}</td>
                                <td className="text-right tabular-nums">
                                  {c.totalVisitasHistorico}
                                </td>
                                <td className="text-right tabular-nums">
                                  {formatMoeda(c.totalGastoHistorico)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </RelatorioTableShell>
                    </details>
                    {data.clientesAnalise.sumidosOcultos > 0 ? (
                      <p className="mt-2 text-xs text-muted">
                        +{data.clientesAnalise.sumidosOcultos} clientes sumidos não exibidos nesta
                        lista.
                      </p>
                    ) : null}
                  </>
                )}
              </div>
            </div>
          </RelatorioChapter>

          <RelatorioChapter chapter="produtosPlanos">
            {produtosPlanosInsight ? (
              <p className="relatorio-briefing__paragraph relatorio-chapter__insight">
                {renderInsightWithComparativo(
                  produtosPlanosInsight,
                  comparativoProsa?.receitaComplementar,
                )}
              </p>
            ) : null}
            <div>
              <h3 className="relatorio-subsection-title">Produtos</h3>
              {data.produtosAnalise.receitaProdutos === 0 &&
              data.produtosAnalise.totalVendas === 0 ? (
                <RelatorioEmptyPremium
                  title="Produtos ainda não movimentaram receita neste período."
                  description="Quando começar a vender produtos, a Vellum IA acompanhará quais itens aumentam o ticket médio."
                />
              ) : (
                <>
                  <div className="relatorio-produtos-highlight">
                    <RelatorioMetricCard
                      label="Total de vendas"
                      value={data.produtosAnalise.totalVendas}
                      size="primary"
                    />
                    <RelatorioMetricCard
                      label="Receita de produtos"
                      value={formatMoeda(data.produtosAnalise.receitaProdutos)}
                      tone="accent"
                      size="primary"
                    />
                    <RelatorioMetricCard
                      label="Ticket médio"
                      value={formatMoeda(data.produtosAnalise.ticketMedioProduto)}
                      size="primary"
                    />
                  </div>
                  <div className="mt-6">
                    <h3 className="relatorio-subsection-title">Top produtos</h3>
                    <RelatorioTableShell
                      context="servicos"
                      isEmpty={data.produtosAnalise.topProdutos.length === 0}
                      emptyMessage="Nenhuma venda de produto no período."
                    >
                      <table className="premium-table relatorio-table">
                        <thead>
                          <tr>
                            <th>Produto</th>
                            <th className="text-right">Quantidade</th>
                            <th className="text-right">Receita</th>
                            <th className="text-right">% do total</th>
                          </tr>
                        </thead>
                        <tbody>
                          {data.produtosAnalise.topProdutos.map((p) => (
                            <tr key={p.nome}>
                              <td>
                                <ServicoEntityCell nome={p.nome} />
                              </td>
                              <td className="text-right tabular-nums">{p.quantidade}</td>
                              <td className="text-right tabular-nums">
                                {formatMoeda(p.receita)}
                              </td>
                              <td className="text-right">
                                <PctCell
                                  value={p.receita}
                                  total={data.produtosAnalise.receitaProdutos}
                                />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </RelatorioTableShell>
                  </div>
                </>
              )}
            </div>

            <div>
              <h3 className="relatorio-subsection-title">Planos</h3>
              <p className="relatorio-subsection-desc">
                Receita recorrente por assinatura — acompanhe assinantes ativos e uso no período.
              </p>
              <div className="relatorio-produtos-highlight">
                <RelatorioMetricCard
                  label="Receita de planos"
                  value={formatMoeda(data.planosAnalise.receitaPlanos)}
                  tone="accent"
                  size="primary"
                />
                <RelatorioMetricCard
                  label="Assinaturas ativas"
                  value={data.planosAnalise.totalAssinaturasAtivas}
                  size="primary"
                />
                <RelatorioMetricCard
                  label="Usos no período"
                  value={data.planosAnalise.totalUsosPeriodo}
                  size="primary"
                />
              </div>
              <div className="mt-6">
                <RelatorioTableShell
                  context="avaliacoes"
                  isEmpty={data.planosAnalise.topPlanos.length === 0}
                  emptyMessage="Nenhum plano com movimentação no período."
                >
                  <table className="premium-table relatorio-table">
                    <thead>
                      <tr>
                        <th>Plano</th>
                        <th className="text-right">Assinantes</th>
                        <th className="text-right">Receita</th>
                        <th className="text-right">Usos no período</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.planosAnalise.topPlanos.map((p) => (
                        <tr key={p.nome}>
                          <td className="font-medium">{p.nome}</td>
                          <td className="text-right tabular-nums">{p.assinantes}</td>
                          <td className="text-right tabular-nums">
                            {formatMoeda(p.receita)}
                          </td>
                          <td className="text-right tabular-nums">{p.usosPeriodo}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </RelatorioTableShell>
              </div>
            </div>
          </RelatorioChapter>

          <RelatorioChapter chapter="graficos">
            {graficosInsight ? (
              <p className="relatorio-briefing__paragraph relatorio-chapter__insight">
                {renderInsightWithComparativo(
                  graficosInsight,
                  comparativoProsa?.receita,
                )}
              </p>
            ) : null}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <RelatorioChartCard title="Evolução mensal" context="financeiro">
                {evolucaoInsuficiente ? (
                  <div className="relatorio-chart-insufficient">
                    <p className="relatorio-chart-insufficient__title">
                      Ainda há pouco histórico para visualizar uma tendência mensal confiável.
                    </p>
                    <p className="relatorio-chart-insufficient__desc">
                      Com mais meses de operação, este painel revelará padrões de receita e volume.
                    </p>
                    <div className="relatorio-chart-insufficient__stats">
                      <div className="relatorio-chart-insufficient__stat">
                        <span className="relatorio-chart-insufficient__stat-label">
                          Receita atual
                        </span>
                        <span className="relatorio-chart-insufficient__stat-value relatorio-chart-insufficient__stat-value--accent">
                          {formatMoeda(data.metricas.receitaTotal)}
                        </span>
                      </div>
                      <div className="relatorio-chart-insufficient__stat">
                        <span className="relatorio-chart-insufficient__stat-label">
                          Atendimentos no período
                        </span>
                        <span className="relatorio-chart-insufficient__stat-value">
                          {data.metricas.compareceu}
                        </span>
                      </div>
                      {data.evolucaoMensal.length > 0 ? (
                        <div className="relatorio-chart-insufficient__stat">
                          <span className="relatorio-chart-insufficient__stat-label">
                            Primeiro período com dados
                          </span>
                          <span className="relatorio-chart-insufficient__stat-value">
                            {data.evolucaoMensal[0].mes}
                          </span>
                        </div>
                      ) : null}
                    </div>
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height={280}>
                    <LineChart data={data.evolucaoMensal}>
                      <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID_STROKE} />
                      <XAxis
                        dataKey="mes"
                        tick={CHART_AXIS_TICK}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} />
                      <Tooltip
                        content={
                          <RelatorioChartTooltip
                            valueFormatter={(v, name) =>
                              name?.includes("Receita") ? formatMoeda(v) : String(v)
                            }
                          />
                        }
                      />
                      <Line
                        type="monotone"
                        dataKey="agendamentos"
                        name="Agendamentos"
                        stroke="var(--accent)"
                        strokeWidth={2.5}
                        dot={false}
                        activeDot={{ r: 5, fill: "var(--accent)" }}
                      />
                      <Line
                        type="monotone"
                        dataKey="receita"
                        name="Receita (R$)"
                        stroke="color-mix(in srgb, var(--accent) 55%, var(--agenda-status-confirmado))"
                        strokeWidth={2.5}
                        dot={false}
                        activeDot={{ r: 5 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </RelatorioChartCard>

              <RelatorioChartCard title="Agendamentos por status" context="financeiro">
                <StatusDonutChart data={statusDonutData} />
              </RelatorioChartCard>
            </div>
          </RelatorioChapter>

          <section className="relatorio-fechamento" aria-labelledby="relatorio-fechamento-titulo">
            <h2 id="relatorio-fechamento-titulo" className="relatorio-fechamento__title">
              Resumo executivo
            </h2>
            {fechamentoInsight ? (
              <p className="relatorio-briefing__paragraph relatorio-chapter__insight">
                {renderInsightWithComparativo(
                  fechamentoInsight,
                  comparativoProsa?.receita,
                )}
              </p>
            ) : null}
            <p className="relatorio-fechamento__narrativa">{fechamentoNarrativa}</p>
            <div className="relatorio-fechamento__grid">
              {fechamento.map((item) => (
                <div key={item.label} className="relatorio-fechamento__item">
                  <p className="relatorio-fechamento__label">{item.label}</p>
                  <p
                    className={`relatorio-fechamento__value ${fechamentoToneClass(item.tone)} ${item.isFallback ? "relatorio-fechamento__value--muted" : ""}`.trim()}
                  >
                    {item.value}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </>
      ) : null}
      </div>
    </RelatoriosPremiumFrame>
  );
}
