import {
  AccountStatus,
  PaymentAttemptStatus,
  SubscriptionStatus,
} from "@/generated/prisma/client";
import { statusUiDePaymentAttempt } from "@/lib/admin-financeiro";
import { formatarMoeda } from "@/lib/format";
import { NICHO_LABELS, type NichoValue } from "@/lib/nicho";
import { prisma } from "@/lib/prisma";

/**
 * Dados da Visão geral do Admin: receita consolidada das 3 fontes (Soluções,
 * Ferramentas, Serviços), KPIs das 4 linhas de negócio e timeline unificada.
 * Critérios de "pago" iguais aos do Financeiro (admin-financeiro.ts).
 */

const MES_CURTO = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
const STATUS_CONTRATO_PAGO = ["ATIVO", "CONCLUIDO"];

export const PERIODOS_VISAO = [
  { valor: "30d", label: "Últimos 30 dias" },
  { valor: "mes", label: "Este mês" },
  { valor: "3m", label: "Últimos 3 meses" },
  { valor: "ano", label: "Este ano" },
] as const;

export type PeriodoVisao = (typeof PERIODOS_VISAO)[number]["valor"];

export function isPeriodoVisao(valor: string | undefined): valor is PeriodoVisao {
  return PERIODOS_VISAO.some((p) => p.valor === valor);
}

type Granularidade = "dia" | "semana" | "mes";

type JanelaPeriodo = {
  inicio: Date;
  fim: Date;
  /** Período de comparação (mesma duração, imediatamente comparável). */
  anteriorInicio: Date;
  anteriorFim: Date;
  granularidade: Granularidade;
  rotuloComparacao: string;
};

function resolverJanela(periodo: PeriodoVisao, agora: Date): JanelaPeriodo {
  const y = agora.getFullYear();
  const m = agora.getMonth();
  const d = agora.getDate();

  if (periodo === "mes") {
    const ultimoDiaMesAnterior = new Date(y, m, 0).getDate();
    return {
      inicio: new Date(y, m, 1),
      fim: agora,
      anteriorInicio: new Date(y, m - 1, 1),
      anteriorFim: new Date(
        y,
        m - 1,
        Math.min(d, ultimoDiaMesAnterior),
        agora.getHours(),
        agora.getMinutes(),
        agora.getSeconds(),
      ),
      granularidade: "dia",
      rotuloComparacao: "vs. mesmo período do mês anterior",
    };
  }

  if (periodo === "3m") {
    const inicio = new Date(y, m - 3, d);
    const duracao = agora.getTime() - inicio.getTime();
    return {
      inicio,
      fim: agora,
      anteriorInicio: new Date(inicio.getTime() - duracao),
      anteriorFim: inicio,
      granularidade: "semana",
      rotuloComparacao: "vs. 3 meses anteriores",
    };
  }

  if (periodo === "ano") {
    return {
      inicio: new Date(y, 0, 1),
      fim: agora,
      anteriorInicio: new Date(y - 1, 0, 1),
      anteriorFim: new Date(y - 1, m, d, agora.getHours(), agora.getMinutes()),
      granularidade: "mes",
      rotuloComparacao: `vs. mesmo período de ${y - 1}`,
    };
  }

  const inicio = new Date(y, m, d - 29);
  return {
    inicio,
    fim: agora,
    anteriorInicio: new Date(y, m, d - 59),
    anteriorFim: inicio,
    granularidade: "dia",
    rotuloComparacao: "vs. 30 dias anteriores",
  };
}

type Bucket = { inicio: Date; label: string };

function montarBuckets(j: JanelaPeriodo): Bucket[] {
  const buckets: Bucket[] = [];
  if (j.granularidade === "mes") {
    let cur = new Date(j.inicio.getFullYear(), j.inicio.getMonth(), 1);
    while (cur <= j.fim) {
      buckets.push({ inicio: cur, label: MES_CURTO[cur.getMonth()] });
      cur = new Date(cur.getFullYear(), cur.getMonth() + 1, 1);
    }
    return buckets;
  }
  const passo = j.granularidade === "semana" ? 7 : 1;
  let cur = new Date(j.inicio.getFullYear(), j.inicio.getMonth(), j.inicio.getDate());
  while (cur <= j.fim) {
    buckets.push({
      inicio: cur,
      label: `${String(cur.getDate()).padStart(2, "0")}/${String(cur.getMonth() + 1).padStart(2, "0")}`,
    });
    cur = new Date(cur.getFullYear(), cur.getMonth(), cur.getDate() + passo);
  }
  return buckets;
}

function indiceBucket(buckets: Bucket[], data: Date): number {
  for (let i = buckets.length - 1; i >= 0; i--) {
    if (data >= buckets[i].inicio) return i;
  }
  return -1;
}

export type FonteReceita = "solucoes" | "ferramentas" | "servicos";

export type PontoReceita = Record<FonteReceita, number> & {
  label: string;
  total: number;
};

type Lancamento = { fonte: FonteReceita; valor: number; data: Date };

async function carregarLancamentosReceita(de: Date, ate: Date): Promise<Lancamento[]> {
  const intervalo = { gte: de, lte: ate };
  const [attempts, compras, contratos] = await Promise.all([
    prisma.paymentAttempt.findMany({
      where: { status: PaymentAttemptStatus.ACREDITADO, criadaEm: intervalo },
      select: { valor: true, status: true, mpStatus: true, criadaEm: true },
    }),
    prisma.compraFerramenta.findMany({
      where: { status: "PAGO", criadoEm: intervalo },
      select: { valorPago: true, criadoEm: true },
    }),
    prisma.contratoServico.findMany({
      where: { status: { in: STATUS_CONTRATO_PAGO }, criadoEm: intervalo },
      select: { valor: true, criadoEm: true },
    }),
  ]);

  const lancamentos: Lancamento[] = [];
  for (const a of attempts) {
    if (statusUiDePaymentAttempt(a.status, a.mpStatus) !== "pago") continue;
    lancamentos.push({ fonte: "solucoes", valor: Number(a.valor), data: a.criadaEm });
  }
  for (const c of compras) {
    lancamentos.push({ fonte: "ferramentas", valor: Number(c.valorPago), data: c.criadoEm });
  }
  for (const c of contratos) {
    lancamentos.push({ fonte: "servicos", valor: Number(c.valor ?? 0), data: c.criadoEm });
  }
  return lancamentos;
}

async function carregarKpis(j: JanelaPeriodo) {
  const periodo = { gte: j.inicio, lte: j.fim };
  const [
    clientesAtivos,
    contasNovas,
    vendasFerramentas,
    contratosAtivos,
    contratosNovos,
    afiliadosAtivos,
    afiliadosTotal,
  ] = await Promise.all([
    prisma.account.count({
      where: { isDemo: false, status: AccountStatus.ATIVO, accountType: "NICHO", excluida: false },
    }),
    prisma.account.count({
      where: { isDemo: false, accountType: "NICHO", excluida: false, createdAt: periodo },
    }),
    prisma.compraFerramenta.count({
      where: { status: "PAGO", valorPago: { gt: 0 }, criadoEm: periodo },
    }),
    prisma.contratoServico.count({ where: { status: "ATIVO" } }),
    prisma.contratoServico.count({
      where: { status: { in: STATUS_CONTRATO_PAGO }, criadoEm: periodo },
    }),
    prisma.afiliado.count({ where: { indicacoes: { some: {} } } }),
    prisma.afiliado.count(),
  ]);

  return {
    clientesAtivos,
    contasNovas,
    vendasFerramentas,
    contratosAtivos,
    contratosNovos,
    afiliadosAtivos,
    afiliadosTotal,
  };
}

export type TipoAtividade =
  | "NOVA_CONTA"
  | "COMPRA_FERRAMENTA"
  | "NOVO_AFILIADO"
  | "CONTRATO_SERVICO"
  | "TRIAL_VENCIDO"
  | "CANCELAMENTO";

export type ItemAtividade = {
  id: string;
  tipo: TipoAtividade;
  ator: string;
  acao: string;
  detalhe: string | null;
  quando: Date;
  href: string;
};

async function carregarAtividadeRecente(
  j: JanelaPeriodo,
  limite: number,
): Promise<ItemAtividade[]> {
  const periodo = { gte: j.inicio, lte: j.fim };
  const [contas, compras, afiliados, contratos, trials, cancelamentos] = await Promise.all([
    prisma.account.findMany({
      where: { isDemo: false, accountType: "NICHO", excluida: false, createdAt: periodo },
      orderBy: { createdAt: "desc" },
      take: limite,
      select: { id: true, nome: true, nicho: true, createdAt: true },
    }),
    // Pagas + "Obter grátis" (valor 0). Cortesia fica de fora: é ação do próprio Admin.
    prisma.compraFerramenta.findMany({
      where: {
        status: "PAGO",
        criadoEm: periodo,
        OR: [{ valorPago: { gt: 0 } }, { metodoPagamento: "GRATUITO" }],
      },
      orderBy: { criadoEm: "desc" },
      take: limite,
      select: {
        id: true,
        valorPago: true,
        metodoPagamento: true,
        criadoEm: true,
        ferramenta: { select: { nome: true } },
        account: { select: { nome: true } },
      },
    }),
    prisma.afiliado.findMany({
      where: { createdAt: periodo },
      orderBy: { createdAt: "desc" },
      take: limite,
      select: { id: true, nome: true, createdAt: true },
    }),
    prisma.contratoServico.findMany({
      where: { status: { in: STATUS_CONTRATO_PAGO }, criadoEm: periodo },
      orderBy: { criadoEm: "desc" },
      take: limite,
      select: {
        id: true,
        valor: true,
        criadoEm: true,
        servico: { select: { nome: true } },
        account: { select: { nome: true } },
      },
    }),
    prisma.account.findMany({
      where: {
        isDemo: false,
        accountType: "NICHO",
        excluida: false,
        status: { in: [AccountStatus.TRIAL, AccountStatus.VENCIDO] },
        trialExpiraEm: periodo,
      },
      orderBy: { trialExpiraEm: "desc" },
      take: limite,
      select: { id: true, nome: true, trialExpiraEm: true },
    }),
    // Só cancelamento de verdade: assinatura que chegou a ser paga e a conta
    // ficou sem outra ATIVA (troca de plano/upgrade também grava CANCELADA).
    prisma.subscription.findMany({
      where: {
        status: SubscriptionStatus.CANCELADA,
        canceladaEm: periodo,
        paymentAttempts: { some: { status: PaymentAttemptStatus.ACREDITADO } },
        account: {
          excluida: false,
          subscriptions: { none: { status: SubscriptionStatus.ATIVA } },
        },
      },
      orderBy: { canceladaEm: "desc" },
      take: limite,
      select: {
        id: true,
        accountId: true,
        canceladaEm: true,
        account: { select: { nome: true } },
      },
    }),
  ]);

  const itens: ItemAtividade[] = [
    ...contas.map((c) => ({
      id: `conta-${c.id}`,
      tipo: "NOVA_CONTA" as const,
      ator: c.nome,
      acao: "criou conta",
      detalhe: NICHO_LABELS[c.nicho as NichoValue] ?? null,
      quando: c.createdAt,
      href: "/admin/contas",
    })),
    ...compras.map((c) => ({
      id: `compra-${c.id}`,
      tipo: "COMPRA_FERRAMENTA" as const,
      ator: c.account.nome,
      acao:
        c.metodoPagamento === "GRATUITO"
          ? `obteve ${c.ferramenta.nome}`
          : `comprou ${c.ferramenta.nome}`,
      detalhe:
        Number(c.valorPago) > 0 ? formatarMoeda(Number(c.valorPago)) : "Gratuito",
      quando: c.criadoEm,
      href: "/admin/financeiro/transacoes",
    })),
    ...afiliados.map((a) => ({
      id: `afiliado-${a.id}`,
      tipo: "NOVO_AFILIADO" as const,
      ator: a.nome,
      acao: "se cadastrou como afiliado",
      detalhe: null,
      quando: a.createdAt,
      href: "/admin#atividade",
    })),
    ...contratos.map((c) => ({
      id: `contrato-${c.id}`,
      tipo: "CONTRATO_SERVICO" as const,
      ator: c.account.nome,
      acao: `contratou ${c.servico.nome}`,
      detalhe: c.valor != null && Number(c.valor) > 0 ? formatarMoeda(Number(c.valor)) : null,
      quando: c.criadoEm,
      href: "/admin/financeiro/transacoes",
    })),
    ...trials.map((t) => ({
      id: `trial-${t.id}`,
      tipo: "TRIAL_VENCIDO" as const,
      ator: t.nome,
      acao: "trial expirou",
      detalhe: null,
      quando: t.trialExpiraEm ?? j.fim,
      href: "/admin/dashboard/trials",
    })),
  ];

  const contasCanceladas = new Set<string>();
  for (const s of cancelamentos) {
    if (contasCanceladas.has(s.accountId)) continue;
    contasCanceladas.add(s.accountId);
    itens.push({
      id: `cancelamento-${s.id}`,
      tipo: "CANCELAMENTO",
      ator: s.account.nome,
      acao: "cancelou a assinatura",
      detalhe: null,
      quando: s.canceladaEm ?? j.fim,
      href: "/admin/dashboard/cancelados",
    });
  }

  return itens
    .sort((a, b) => b.quando.getTime() - a.quando.getTime())
    .slice(0, limite);
}

const arredondar = (v: number) => Math.round(v * 100) / 100;

export async function carregarVisaoGeralAdmin(
  periodo: PeriodoVisao,
  agora: Date = new Date(),
) {
  const janela = resolverJanela(periodo, agora);
  const buckets = montarBuckets(janela);

  const [lancamentos, mrrAgg, kpis, atividades] = await Promise.all([
    carregarLancamentosReceita(janela.anteriorInicio, janela.fim),
    prisma.subscription.aggregate({
      where: {
        status: SubscriptionStatus.ATIVA,
        OR: [{ cortesiaAte: null }, { cortesiaAte: { lte: agora } }],
      },
      _sum: { precoPagoNoMomento: true },
    }),
    carregarKpis(janela),
    carregarAtividadeRecente(janela, 15),
  ]);

  const porFonte: Record<FonteReceita, number> = { solucoes: 0, ferramentas: 0, servicos: 0 };
  let totalAnterior = 0;
  const serie: PontoReceita[] = buckets.map((b) => ({
    label: b.label,
    solucoes: 0,
    ferramentas: 0,
    servicos: 0,
    total: 0,
  }));

  for (const l of lancamentos) {
    if (l.data >= janela.inicio) {
      porFonte[l.fonte] += l.valor;
      const i = indiceBucket(buckets, l.data);
      if (i >= 0) {
        serie[i][l.fonte] += l.valor;
        serie[i].total += l.valor;
      }
    } else if (l.data <= janela.anteriorFim) {
      totalAnterior += l.valor;
    }
  }

  const total = porFonte.solucoes + porFonte.ferramentas + porFonte.servicos;

  return {
    receita: {
      total: arredondar(total),
      porFonte: {
        solucoes: arredondar(porFonte.solucoes),
        ferramentas: arredondar(porFonte.ferramentas),
        servicos: arredondar(porFonte.servicos),
      },
      totalAnterior: arredondar(totalAnterior),
      variacaoPct: totalAnterior > 0 ? ((total - totalAnterior) / totalAnterior) * 100 : null,
      rotuloComparacao: janela.rotuloComparacao,
      mrr: Number(mrrAgg._sum.precoPagoNoMomento ?? 0),
    },
    serie: serie.map((p) => ({
      label: p.label,
      solucoes: arredondar(p.solucoes),
      ferramentas: arredondar(p.ferramentas),
      servicos: arredondar(p.servicos),
      total: arredondar(p.total),
    })),
    kpis,
    atividades,
  };
}
