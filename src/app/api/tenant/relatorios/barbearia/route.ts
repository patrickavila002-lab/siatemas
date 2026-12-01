import { auth } from "@/lib/auth";
import { getServicosDoAgendamento } from "@/lib/agendamento-servicos";
import { getPeriodoAnteriorEquivalente } from "@/lib/financeiro-periodo";
import { isComparativoTemporalValido } from "@/lib/plataforma-insights-config";
import { prisma } from "@/lib/prisma";
import {
  buildComparativoTemporal,
  fetchMetricasComparativoPeriodo,
  type ComparativoTemporal,
} from "@/lib/relatorios/barbearia-comparativo-server";
import { buildClientesAnalise } from "@/lib/relatorios/barbearia-clientes-analise";
import { buildProdutosPlanosAnalise } from "@/lib/relatorios/barbearia-produtos-planos-analise";
import {
  buildScopeWhere,
  buildScopeWhereWithLegacy,
  resolveQueryScope,
} from "@/lib/unidade-scope";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

function toLocalDateInput(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user?.accountId) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const accountId = session.user.accountId;
  const { scopeId, scopeType, unidadeId } = await resolveQueryScope(accountId);
  const scopeWhere = buildScopeWhere(scopeId, scopeType);
  const legacyScopeWhere = buildScopeWhereWithLegacy(accountId, scopeId, scopeType);

  const { searchParams } = new URL(request.url);
  const dataInicio = searchParams.get("dataInicio");
  const dataFim = searchParams.get("dataFim");
  const profissionalId = searchParams.get("profissionalId") || null;

  const inicio = dataInicio
    ? new Date(dataInicio)
    : new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  const fim = dataFim ? new Date(`${dataFim}T23:59:59`) : new Date();

  const whereAgendamento = {
    ...legacyScopeWhere,
    dataHoraInicio: { gte: inicio, lte: fim },
    ...(profissionalId ? { profissionalId } : {}),
  };

  const whereFinanceiro = {
    ...scopeWhere,
    data: { gte: inicio, lte: fim },
    tipo: "RECEITA" as const,
    ...(profissionalId ? { agendamento: { profissionalId } } : {}),
  };

  const [
    agendamentos,
    movimentos,
    profissionais,
    avaliacoes,
    totalClientes,
    primeirosAgendamentos,
    totalAtendimentosHistorico,
    escopoCreatedAt,
  ] = await Promise.all([
    prisma.agendamento.findMany({
      where: whereAgendamento,
      include: {
        profissional: { select: { id: true, nome: true } },
        servico: {
          select: { id: true, nome: true, preco: true, duracaoMinutos: true },
        },
        itens: {
          include: {
            servico: {
              select: { id: true, nome: true, preco: true, duracaoMinutos: true },
            },
          },
        },
        cliente: { select: { id: true, nome: true } },
      },
      orderBy: { dataHoraInicio: "asc" },
    }),
    prisma.movimentoFinanceiro.findMany({
      where: whereFinanceiro,
      include: {
        agendamento: {
          include: {
            profissional: { select: { id: true, nome: true } },
            servico: { select: { nome: true } },
            itens: {
              include: { servico: { select: { id: true, nome: true } } },
            },
          },
        },
      },
    }),
    prisma.profissional.findMany({
      where: { ...scopeWhere, ativo: true },
      select: { id: true, nome: true },
    }),
    prisma.avaliacao.findMany({
      where: { ...legacyScopeWhere, criadaEm: { gte: inicio, lte: fim } },
      select: {
        nota: true,
        comentario: true,
        autorNome: true,
        criadaEm: true,
      },
    }),
    prisma.cliente.count({ where: legacyScopeWhere }),
    prisma.agendamento.groupBy({
      by: ["clienteId"],
      where: legacyScopeWhere,
      _min: { dataHoraInicio: true },
    }),
    prisma.agendamento.count({
      where: { ...legacyScopeWhere, status: "COMPARECEU" },
    }),
    unidadeId
      ? prisma.unidade.findFirst({
          where: { id: unidadeId, accountId, ativa: true },
          select: { createdAt: true },
        })
      : prisma.account.findUnique({
          where: { id: accountId },
          select: { createdAt: true },
        }),
  ]);

  const unidadeCreatedAt = escopoCreatedAt?.createdAt ?? null;
  const unidadeTemHistorico = totalAtendimentosHistorico > 0;
  const dataCriacaoUnidade = unidadeCreatedAt
    ? toLocalDateInput(unidadeCreatedAt)
    : null;

  const novosClientes = primeirosAgendamentos.filter((item) => {
    const primeiro = item._min.dataHoraInicio;
    return primeiro && primeiro >= inicio && primeiro <= fim;
  }).length;

  const totalAgendamentos = agendamentos.length;
  const confirmados = agendamentos.filter(
    (a) => a.status === "CONFIRMADO" || a.status === "COMPARECEU",
  ).length;
  const cancelados = agendamentos.filter((a) => a.status === "CANCELADO").length;
  const faltou = agendamentos.filter((a) => a.status === "FALTOU").length;
  const compareceu = agendamentos.filter((a) => a.status === "COMPARECEU").length;
  const absenteismo =
    totalAgendamentos > 0
      ? ((faltou / totalAgendamentos) * 100).toFixed(1)
      : "0";

  const receitaTotal = movimentos.reduce((sum, m) => sum + Number(m.valor), 0);
  const ticketMedio = compareceu > 0 ? receitaTotal / compareceu : 0;

  const evolucaoMensal: Record<
    string,
    { mes: string; agendamentos: number; receita: number }
  > = {};
  for (let i = 5; i >= 0; i--) {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const label = d.toLocaleDateString("pt-BR", {
      month: "short",
      year: "2-digit",
    });
    evolucaoMensal[key] = { mes: label, agendamentos: 0, receita: 0 };
  }

  agendamentos.forEach((a) => {
    const key = `${a.dataHoraInicio.getFullYear()}-${String(a.dataHoraInicio.getMonth() + 1).padStart(2, "0")}`;
    if (evolucaoMensal[key]) evolucaoMensal[key].agendamentos++;
  });

  movimentos.forEach((m) => {
    const key = `${m.data.getFullYear()}-${String(m.data.getMonth() + 1).padStart(2, "0")}`;
    if (evolucaoMensal[key]) evolucaoMensal[key].receita += Number(m.valor);
  });

  const servicosMap: Record<
    string,
    { nome: string; total: number; receita: number }
  > = {};

  for (const agendamento of agendamentos) {
    const servicos = getServicosDoAgendamento(agendamento);
    for (const servico of servicos) {
      if (!servicosMap[servico.id]) {
        servicosMap[servico.id] = {
          nome: servico.nome,
          total: 0,
          receita: 0,
        };
      }
      servicosMap[servico.id].total++;
    }
  }

  movimentos.forEach((m) => {
    if (!m.agendamento) return;
    const servicos = getServicosDoAgendamento(m.agendamento).filter(
      (s) => !s.cobertoPlano,
    );
    if (servicos.length === 0) return;

    const valorPorServico = Number(m.valor) / servicos.length;
    for (const servico of servicos) {
      const entry = servicosMap[servico.id];
      if (entry) {
        entry.receita += valorPorServico;
      }
    }
  });

  const servicosRanking = Object.values(servicosMap)
    .sort((a, b) => b.total - a.total)
    .slice(0, 10);

  const profissionalMap: Record<
    string,
    { nome: string; atendimentos: number; receita: number }
  > = {};
  agendamentos.forEach((a) => {
    if (!a.profissional) return;
    if (!profissionalMap[a.profissional.id]) {
      profissionalMap[a.profissional.id] = {
        nome: a.profissional.nome,
        atendimentos: 0,
        receita: 0,
      };
    }
    if (a.status === "COMPARECEU") {
      profissionalMap[a.profissional.id].atendimentos++;
    }
  });

  movimentos.forEach((m) => {
    if (m.agendamento?.profissional) {
      const id = m.agendamento.profissional.id;
      if (profissionalMap[id]) {
        profissionalMap[id].receita += Number(m.valor);
      }
    }
  });

  const produtividadeProfissionais = Object.values(profissionalMap).sort(
    (a, b) => b.atendimentos - a.atendimentos,
  );

  const statusDistribuicao = [
    { nome: "Confirmado", valor: confirmados, cor: "#22C55E" },
    { nome: "Compareceu", valor: compareceu, cor: "#667491" },
    { nome: "Cancelado", valor: cancelados, cor: "#EF4444" },
    { nome: "Faltou", valor: faltou, cor: "#F97316" },
    {
      nome: "Aguardando",
      valor: agendamentos.filter((a) => a.status === "AGUARDANDO").length,
      cor: "#D4A04E",
    },
  ].filter((s) => s.valor > 0);

  const notaMedia =
    avaliacoes.length > 0
      ? (
          avaliacoes.reduce((sum, a) => sum + a.nota, 0) / avaliacoes.length
        ).toFixed(1)
      : null;

  const [clientesAnalise, { produtosAnalise, planosAnalise }] = await Promise.all([
    buildClientesAnalise({
      scopeWhere: legacyScopeWhere,
      inicio,
      fim,
      profissionalId,
    }),
    buildProdutosPlanosAnalise({ scopeWhere, inicio, fim }),
  ]);

  const metricasAtuais = {
    receitaTotal,
    compareceu,
    clientesAtendidos: clientesAnalise.resumo.clientesAtendidosNoPeriodo,
    receitaComplementar:
      produtosAnalise.receitaProdutos + planosAnalise.receitaPlanos,
  };

  let comparativo: ComparativoTemporal = { valido: false };

  const periodoAnterior = getPeriodoAnteriorEquivalente({ inicio, fim, label: "" });

  if (isComparativoTemporalValido(periodoAnterior.inicio, unidadeCreatedAt)) {
    const metricasAnteriores = await fetchMetricasComparativoPeriodo({
      scopeWhere,
      legacyScopeWhere,
      inicio: periodoAnterior.inicio,
      fim: periodoAnterior.fim,
      profissionalId,
    });
    comparativo = buildComparativoTemporal(metricasAtuais, metricasAnteriores);
  }

  return NextResponse.json({
    periodo: { inicio: inicio.toISOString(), fim: fim.toISOString() },
    unidadeTemHistorico,
    dataCriacaoUnidade,
    metricas: {
      totalAgendamentos,
      confirmados,
      cancelados,
      faltou,
      compareceu,
      absenteismo,
      receitaTotal,
      ticketMedio,
      novosClientes,
      totalClientes,
      notaMedia,
      totalAvaliacoes: avaliacoes.length,
    },
    evolucaoMensal: Object.values(evolucaoMensal),
    servicosRanking,
    produtividadeProfissionais,
    statusDistribuicao,
    profissionais,
    clientesAnalise,
    produtosAnalise,
    planosAnalise,
    comparativo,
  });
}
