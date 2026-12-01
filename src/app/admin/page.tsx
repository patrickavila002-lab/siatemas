import { AdminCard } from "@/components/admin/admin-page-shell";
import { AdminReceitaChart } from "@/components/admin/admin-receita-chart";
import { uiDaAtividade } from "@/lib/admin-atividade-ui";
import { carregarAlertasAdmin } from "@/lib/admin-dashboard";
import {
  carregarVisaoGeralAdmin,
  isPeriodoVisao,
  PERIODOS_VISAO,
  type FonteReceita,
  type PeriodoVisao,
} from "@/lib/admin-visao-geral";
import { requireSuperAdmin } from "@/lib/auth-guards";
import { cn } from "@/lib/cn";
import { formatarDataHora, formatarMoeda } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { tempoRelativo } from "@/lib/tempo-relativo";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  ClipboardList,
  Globe,
  LifeBuoy,
  Users,
  Wallet,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import Link from "next/link";

const FONTES: { chave: FonteReceita; label: string; cor: string }[] = [
  { chave: "solucoes", label: "Soluções", cor: "var(--viz-solucoes)" },
  { chave: "ferramentas", label: "Ferramentas", cor: "var(--viz-ferramentas)" },
  { chave: "servicos", label: "Serviços", cor: "var(--viz-servicos)" },
];

function subtituloMes(data: Date): string {
  const mes = data.toLocaleDateString("pt-BR", { month: "long" });
  return `${mes.charAt(0).toUpperCase()}${mes.slice(1)} ${data.getFullYear()} · Vellum IA`;
}

function formatarPct(valor: number): string {
  return `${valor >= 0 ? "+" : ""}${valor.toFixed(1).replace(".", ",")}%`;
}

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ periodo?: string }>;
}) {
  await requireSuperAdmin();

  const { periodo: periodoParam } = await searchParams;
  const periodo: PeriodoVisao = isPeriodoVisao(periodoParam) ? periodoParam : "mes";
  const agora = new Date();

  const [
    visao,
    alertas,
    chamadosAbertos,
  ] =
    await Promise.all([
      carregarVisaoGeralAdmin(periodo, agora),
      carregarAlertasAdmin(),
      prisma.chamado.count({
        where: { status: { in: ["ABERTO", "EM_ATENDIMENTO"] } },
      }),
    ]);

  const { receita, kpis, atividades } = visao;

  const cardsKpi: {
    label: string;
    valor: number;
    sub: string;
    Icon: LucideIcon;
    tom: string;
    href: string;
  }[] = [
    {
      label: "Clientes ativos",
      valor: kpis.clientesAtivos,
      sub: `+${kpis.contasNovas} conta${kpis.contasNovas === 1 ? "" : "s"} nova${kpis.contasNovas === 1 ? "" : "s"} no período`,
      Icon: Users,
      tom: uiDaAtividade("NOVA_CONTA").className,
      href: "/admin/contas",
    },
    {
      label: "Chamados em aberto",
      valor: chamadosAbertos,
      sub: "Esperando resposta do suporte",
      Icon: LifeBuoy,
      tom: uiDaAtividade("CONTRATO_SERVICO").className,
      href: "/admin/chamados",
    },
  ];

  const atalhos: { href: string; titulo: string; desc: string; Icon: LucideIcon }[] = [
    {
      href: "/admin/contas",
      titulo: "Contas",
      desc: "Gerenciar contas, planos, status e exclusão.",
      Icon: Users,
    },
    {
      href: "/admin/planos",
      titulo: "Planos",
      desc: "Criar, editar e ativar planos de assinatura.",
      Icon: ClipboardList,
    },
    {
      href: "/admin/chamados",
      titulo: "Chamados",
      desc: `${chamadosAbertos} em aberto · suporte aos clientes.`,
      Icon: LifeBuoy,
    },
    {
      href: "/admin/financeiro",
      titulo: "Financeiro",
      desc: "Transações, renovações, cortesias e notas.",
      Icon: Wallet,
    },
    {
      href: "/admin/configuracoes?tab=site",
      titulo: "Site",
      desc: "Textos, logos, cores e fundos da home pública.",
      Icon: Globe,
    },
  ];

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-display text-3xl font-bold text-foreground">Visão geral</h1>
          <p className="mt-1 text-[15px] text-muted">{subtituloMes(agora)}</p>
        </div>
        <nav aria-label="Período" className="max-w-full overflow-x-auto">
          <div className="inline-flex rounded-xl border border-border bg-surface p-1">
            {PERIODOS_VISAO.map((p) => {
              const ativo = p.valor === periodo;
              return (
                <Link
                  key={p.valor}
                  href={`/admin?periodo=${p.valor}`}
                  scroll={false}
                  aria-current={ativo ? "page" : undefined}
                  className={cn(
                    "whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition",
                    ativo
                      ? "bg-[var(--color-accent)] text-white shadow-sm"
                      : "text-muted hover:text-foreground",
                  )}
                >
                  {p.label}
                </Link>
              );
            })}
          </div>
        </nav>
      </header>

      {alertas.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {alertas.map((alerta) => (
            <Link
              key={alerta.id}
              href={alerta.href}
              className={cn(
                "inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium transition-colors",
                alerta.gravidade === "danger" &&
                  "border-[color-mix(in_srgb,var(--color-destructive)_35%,transparent)] bg-[color-mix(in_srgb,var(--color-destructive)_10%,transparent)] text-[var(--color-destructive)] hover:bg-[color-mix(in_srgb,var(--color-destructive)_16%,transparent)]",
                alerta.gravidade === "warn" &&
                  "border-[color-mix(in_srgb,var(--color-warn,#b86b00)_35%,transparent)] bg-[color-mix(in_srgb,var(--color-warn,#b86b00)_10%,transparent)] text-[var(--color-warn,#b86b00)] hover:bg-[color-mix(in_srgb,var(--color-warn,#b86b00)_16%,transparent)]",
                alerta.gravidade === "info" &&
                  "border-[color-mix(in_srgb,var(--color-accent)_35%,transparent)] bg-[color-mix(in_srgb,var(--color-accent)_10%,transparent)] text-[var(--color-accent)] hover:bg-[color-mix(in_srgb,var(--color-accent)_16%,transparent)]",
              )}
            >
              <AlertTriangle className="h-4 w-4" aria-hidden />
              <span>{alerta.mensagem}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </Link>
          ))}
        </div>
      ) : null}

      {/* Linha 1 — Receita consolidada */}
      <AdminCard static className="p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-widest text-muted">
              Receita total
            </p>
            <p className="mt-2 font-display text-4xl font-bold tabular-nums text-foreground sm:text-5xl">
              {formatarMoeda(receita.total)}
            </p>
            {receita.variacaoPct === null ? (
              <p className="mt-2 text-sm text-muted">
                Sem receita no período anterior para comparar
              </p>
            ) : (
              <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold tabular-nums",
                    receita.variacaoPct >= 0
                      ? "bg-[color-mix(in_srgb,var(--color-success)_12%,transparent)] text-[var(--color-success)]"
                      : "bg-[color-mix(in_srgb,var(--color-destructive)_12%,transparent)] text-[var(--color-destructive)]",
                  )}
                >
                  {receita.variacaoPct >= 0 ? (
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
                  ) : (
                    <ArrowDownRight className="h-3.5 w-3.5" aria-hidden />
                  )}
                  {formatarPct(receita.variacaoPct)}
                </span>
                <span className="text-muted">
                  {receita.rotuloComparacao} ({formatarMoeda(receita.totalAnterior)})
                </span>
              </p>
            )}
          </div>

          <Link
            href="/admin/dashboard/mrr"
            className="group rounded-xl border border-border px-4 py-3 transition hover:border-[color-mix(in_srgb,var(--color-accent)_45%,transparent)] sm:text-right"
          >
            <p className="text-[11px] font-medium uppercase tracking-widest text-muted">
              MRR atual
            </p>
            <p className="mt-1 font-display text-xl font-bold tabular-nums text-foreground">
              {formatarMoeda(receita.mrr)}
            </p>
            <p className="mt-0.5 text-xs text-muted transition group-hover:text-[var(--color-accent)]">
              ARR {formatarMoeda(receita.mrr * 12)} →
            </p>
          </Link>
        </div>

        <div
          className="mt-5 flex h-2 w-full gap-[2px] overflow-hidden rounded-full bg-foreground/[0.06]"
          aria-hidden
        >
          {receita.total > 0
            ? FONTES.map((f) => {
                const v = receita.porFonte[f.chave];
                if (v <= 0) return null;
                return (
                  <span
                    key={f.chave}
                    className="h-full"
                    style={{ width: `${(v / receita.total) * 100}%`, background: f.cor }}
                  />
                );
              })
            : null}
        </div>
        <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm">
          {FONTES.map((f) => {
            const v = receita.porFonte[f.chave];
            return (
              <li key={f.chave} className="flex items-center gap-2">
                <span
                  aria-hidden
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ background: f.cor }}
                />
                <span className="text-muted">{f.label}</span>
                <span className="font-semibold tabular-nums text-foreground">
                  {formatarMoeda(v)}
                </span>
                {receita.total > 0 ? (
                  <span className="text-xs tabular-nums text-muted">
                    {Math.round((v / receita.total) * 100)}%
                  </span>
                ) : null}
              </li>
            );
          })}
        </ul>

        <div className="mt-6 border-t border-border pt-5">
          <AdminReceitaChart serie={visao.serie} />
        </div>
      </AdminCard>

      {/* Linha 2 — KPIs */}
      <div className="grid gap-3 sm:grid-cols-2">
        {cardsKpi.map((kpi) => (
          <Link
            key={kpi.label}
            href={kpi.href}
            className="group block"
            aria-label={`${kpi.label}: ${kpi.valor}. Ver detalhes`}
          >
            <AdminCard className="relative h-full p-5">
              <span
                className={cn(
                  "flex h-9 w-9 items-center justify-center rounded-xl",
                  kpi.tom,
                )}
              >
                <kpi.Icon className="h-[18px] w-[18px]" aria-hidden />
              </span>
              <p className="mt-4 font-display text-3xl font-bold tabular-nums text-foreground">
                {kpi.valor.toLocaleString("pt-BR")}
              </p>
              <p className="mt-0.5 text-sm font-medium text-foreground">{kpi.label}</p>
              <p className="mt-1 text-xs text-muted">{kpi.sub}</p>
              <ArrowRight
                aria-hidden
                className="absolute right-4 top-5 h-3.5 w-3.5 text-muted opacity-0 transition group-hover:translate-x-0.5 group-hover:opacity-100"
              />
            </AdminCard>
          </Link>
        ))}
      </div>

      {/* Linha 3 — Atividade recente */}
      <AdminCard static id="atividade" className="scroll-mt-6 p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-lg font-semibold text-foreground">
            Atividade recente
          </h2>
          <Link
            href="/admin/operacoes"
            className="text-sm font-semibold text-[var(--color-accent)] hover:underline"
          >
            Ver toda atividade →
          </Link>
        </div>

        {atividades.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted">
            Nenhuma atividade neste período.
          </p>
        ) : (
          <ol>
            {atividades.map((a, i) => {
              const ui = uiDaAtividade(a.tipo);
              return (
                <li key={a.id} className="relative flex gap-3 pb-4 last:pb-0">
                  {i < atividades.length - 1 ? (
                    <span
                      aria-hidden
                      className="absolute bottom-0 left-4 top-9 w-px bg-border"
                    />
                  ) : null}
                  <span
                    className={cn(
                      "relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
                      ui.className,
                    )}
                  >
                    <ui.Icon className="h-4 w-4" aria-hidden />
                  </span>
                  <Link href={a.href} className="group min-w-0 flex-1 pt-0.5">
                    <p className="text-[15px] leading-snug text-foreground">
                      <span className="font-semibold transition-colors group-hover:text-[var(--color-accent)]">
                        {a.ator}
                      </span>{" "}
                      <span className="text-muted">{a.acao}</span>
                      {a.detalhe ? (
                        <span className="text-muted"> · {a.detalhe}</span>
                      ) : null}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted">
                      <span className="font-medium">{ui.label}</span>
                      <span aria-hidden>·</span>
                      <time dateTime={a.quando.toISOString()} title={formatarDataHora(a.quando)}>
                        {tempoRelativo(a.quando, agora)}
                      </time>
                    </p>
                  </Link>
                </li>
              );
            })}
          </ol>
        )}
      </AdminCard>

      {/* Linha 4 — Atalhos */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {atalhos.map((item) => (
          <Link key={item.href} href={item.href} className="group block">
            <AdminCard className="h-full p-5">
              <item.Icon
                className="h-7 w-7 text-[var(--color-accent)] transition-transform group-hover:scale-105"
                aria-hidden
              />
              <h2 className="mt-3 font-semibold text-foreground">{item.titulo}</h2>
              <p className="mt-1 text-sm text-muted">{item.desc}</p>
            </AdminCard>
          </Link>
        ))}
      </div>
    </div>
  );
}
