import "server-only";

import { formatarHora, startOfDayBR, toDateKeyBR } from "@/lib/agenda-date";
import { getNomeServicos } from "@/lib/agendamento-servicos";
import { idsClientesNaoVoltaram } from "@/lib/clientes-nao-voltaram";
import { calcularDiagnostico, respostasDiagnosticoSchema } from "@/lib/diagnostico-barbearia";
import { dicaPlataforma, type DicaPlataforma } from "@/lib/dica-plataforma";
import { getMetaAtiva, type MetaCaixinhaResumo } from "@/lib/metas-caixinha";
import { prisma } from "@/lib/prisma";

/**
 * Dados do painel "dinheiro primeiro" (barbearia vinda do diagnóstico):
 * receita de hoje/semana/mês, a lista do dia, meta ativa e a dica.
 * Tudo no fuso de São Paulo; semana começa na segunda.
 */

export type PainelDinheiroItem = {
  id: string;
  clienteNome: string;
  /** Pet shop: nome do pet do atendimento. */
  petNome?: string | null;
  /** Alerta do pet (alergia/temperamento) pro selo da linha. */
  petAlergias?: string | null;
  petObservacoes?: string | null;
  servico: string;
  valor: number;
  hora: string;
  status: string;
};

export type PainelDinheiroData = {
  receita: { hoje: number; semana: number; mes: number };
  /** Receita de cada dia da semana atual (0 = segunda … 6 = domingo). */
  receitaSemanaPorDia: number[];
  /** Índice do dia de hoje em `receitaSemanaPorDia`. */
  diaHojeIndice: number;
  itensHoje: PainelDinheiroItem[];
  meta: MetaCaixinhaResumo | null;
  dica: DicaPlataforma;
  /** Real (últimos 7 dias) vs projeção semanal do diagnóstico, em %. */
  realVsProjecao: number | null;
};

function somarDias(dateKey: string, dias: number): string {
  const d = new Date(`${dateKey}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

function diaDaSemanaSegunda0(dateKey: string): number {
  // 0 = segunda … 6 = domingo
  return (new Date(`${dateKey}T12:00:00Z`).getUTCDay() + 6) % 7;
}

function horaBR(agora: Date): number {
  return Number(
    new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Sao_Paulo",
      hour: "2-digit",
      hourCycle: "h23",
    }).format(agora),
  );
}

export async function getPainelDinheiro(
  unidadeId: string,
  diagnostico: unknown,
  agora = new Date(),
  opts: { pet?: boolean; estetica?: boolean } = {},
): Promise<PainelDinheiroData> {
  const hojeKey = toDateKeyBR(agora);
  const inicioHoje = startOfDayBR(hojeKey);
  const inicioAmanha = startOfDayBR(somarDias(hojeKey, 1));
  const inicioOntem = startOfDayBR(somarDias(hojeKey, -1));
  const segundaKey = somarDias(hojeKey, -diaDaSemanaSegunda0(hojeKey));
  const inicioSemana = startOfDayBR(segundaKey);
  const inicioSemanaPassada = startOfDayBR(somarDias(segundaKey, -7));
  // Semana passada até o mesmo ponto da semana: comparação justa.
  const mesmoPontoSemanaPassada = new Date(agora.getTime() - 7 * 86_400_000);
  const inicioMes = startOfDayBR(`${hojeKey.slice(0, 7)}-01`);
  const seteDiasAtras = new Date(agora.getTime() - 7 * 86_400_000);

  const receitaEntre = (gte: Date, lt: Date) =>
    prisma.movimentoFinanceiro
      .aggregate({
        where: { unidadeId, tipo: "RECEITA", data: { gte, lt } },
        _sum: { valor: true },
      })
      .then((r) => Number(r._sum.valor ?? 0));

  const [
    hoje,
    semana,
    mes,
    semanaPassada,
    ultimos7,
    atendimentosOntem,
    agendamentosHoje,
    primeiraReceita,
    meta,
    naoVoltaram,
    topServico,
    receitasSemana,
  ] = await Promise.all([
    receitaEntre(inicioHoje, inicioAmanha),
    receitaEntre(inicioSemana, inicioAmanha),
    receitaEntre(inicioMes, inicioAmanha),
    receitaEntre(inicioSemanaPassada, mesmoPontoSemanaPassada),
    receitaEntre(seteDiasAtras, agora),
    prisma.agendamento.count({
      where: {
        unidadeId,
        status: "COMPARECEU",
        dataHoraInicio: { gte: inicioOntem, lt: inicioHoje },
      },
    }),
    prisma.agendamento.findMany({
      where: {
        unidadeId,
        dataHoraInicio: { gte: inicioHoje, lt: inicioAmanha },
        status: { notIn: ["CANCELADO"] },
      },
      // Crescente: o próximo cliente fica no topo da lista "Hoje".
      orderBy: { dataHoraInicio: "asc" },
      take: 50,
      select: {
        id: true,
        dataHoraInicio: true,
        precoCobrado: true,
        status: true,
        cliente: { select: { nome: true } },
        pet: { select: { nome: true, alergias: true, observacoes: true } },
        servico: { select: { nome: true } },
        itens: {
          select: {
            servicoId: true,
            duracaoMinutos: true,
            valor: true,
            cobertoPlano: true,
            servico: { select: { nome: true } },
          },
        },
      },
    }),
    prisma.movimentoFinanceiro.findFirst({
      where: { unidadeId, tipo: "RECEITA" },
      orderBy: { data: "asc" },
      select: { data: true },
    }),
    getMetaAtiva(unidadeId, diagnostico),
    idsClientesNaoVoltaram({ unidadeId }, agora).then((ids) => ids.length),
    prisma.agendamentoItem.groupBy({
      by: ["servicoId"],
      where: {
        agendamento: {
          unidadeId,
          status: "COMPARECEU",
          dataHoraInicio: { gte: new Date(agora.getTime() - 30 * 86_400_000) },
        },
      },
      _sum: { valor: true },
      orderBy: { _sum: { valor: "desc" } },
      take: 1,
    }),
    prisma.movimentoFinanceiro.findMany({
      where: { unidadeId, tipo: "RECEITA", data: { gte: inicioSemana, lt: inicioAmanha } },
      select: { data: true, valor: true },
    }),
  ]);

  const receitaSemanaPorDia = [0, 0, 0, 0, 0, 0, 0];
  for (const r of receitasSemana) {
    receitaSemanaPorDia[diaDaSemanaSegunda0(toDateKeyBR(r.data))] += Number(r.valor);
  }

  const servicoMaisLucrativo = topServico[0]
    ? ((
        await prisma.servico.findUnique({
          where: { id: topServico[0].servicoId },
          select: { nome: true },
        })
      )?.nome ?? null)
    : null;

  const atendimentosHoje = agendamentosHoje.filter(
    (a) => a.status === "COMPARECEU",
  ).length;

  const dica = dicaPlataforma({
    horaAtual: horaBR(agora),
    atendimentosHoje,
    atendimentosOntem,
    registrouAntesDeHoje: Boolean(primeiraReceita && primeiraReceita.data < inicioHoje),
    receitaSemana: semana,
    receitaSemanaPassada: semanaPassada,
    meta: meta && !meta.conquistadaEm ? meta : null,
    clientesNaoVoltaram: naoVoltaram,
    servicoMaisLucrativo,
    pet: opts.pet,
    estetica: opts.estetica,
  });

  let realVsProjecao: number | null = null;
  const diag = respostasDiagnosticoSchema.safeParse(diagnostico);
  if (diag.success && primeiraReceita && primeiraReceita.data <= seteDiasAtras) {
    const r = calcularDiagnostico(diag.data);
    const projecaoSemana = r.faturamentoDia * diag.data.diasSemana;
    if (projecaoSemana > 0) {
      realVsProjecao = Math.round(((ultimos7 - projecaoSemana) / projecaoSemana) * 100);
    }
  }

  return {
    receita: { hoje, semana, mes },
    receitaSemanaPorDia,
    diaHojeIndice: diaDaSemanaSegunda0(hojeKey),
    itensHoje: agendamentosHoje.map((a) => ({
      id: a.id,
      clienteNome: a.cliente.nome,
      petNome: a.pet?.nome ?? null,
      petAlergias: a.pet?.alergias ?? null,
      petObservacoes: a.pet?.observacoes ?? null,
      servico: getNomeServicos(a),
      valor: Number(a.precoCobrado),
      hora: formatarHora(a.dataHoraInicio),
      status: a.status,
    })),
    meta,
    dica,
    realVsProjecao,
  };
}

export type ServicoRegistro = { id: string; nome: string; preco: number };

/** Serviços da unidade pro registro rápido, o mais usado (60 dias) primeiro. */
export async function servicosPorUso(unidadeId: string): Promise<ServicoRegistro[]> {
  const [servicos, uso] = await Promise.all([
    prisma.servico.findMany({
      where: { unidadeId, ativo: true },
      orderBy: { nome: "asc" },
      select: { id: true, nome: true, preco: true },
    }),
    prisma.agendamentoItem.groupBy({
      by: ["servicoId"],
      where: {
        agendamento: {
          unidadeId,
          dataHoraInicio: { gte: new Date(Date.now() - 60 * 86_400_000) },
        },
      },
      _count: { id: true },
    }),
  ]);
  const usos = new Map(uso.map((u) => [u.servicoId, u._count.id]));
  return servicos
    .map((s) => ({ id: s.id, nome: s.nome, preco: Number(s.preco) }))
    .sort((a, b) => (usos.get(b.id) ?? 0) - (usos.get(a.id) ?? 0));
}

/**
 * Lucro real do mês (receitas − despesas lançadas), mas só depois de 30 dias
 * de conta e com movimento no mês — antes disso o card fica na projeção do
 * diagnóstico.
 */
export async function lucroRealDoMes(
  unidadeId: string,
  unidadeCriadaEm: Date,
  agora = new Date(),
): Promise<number | null> {
  if (unidadeCriadaEm.getTime() + 30 * 86_400_000 > agora.getTime()) return null;
  const hojeKey = toDateKeyBR(agora);
  const inicioMes = startOfDayBR(`${hojeKey.slice(0, 7)}-01`);
  const porTipo = await prisma.movimentoFinanceiro.groupBy({
    by: ["tipo"],
    where: { unidadeId, data: { gte: inicioMes, lte: agora } },
    _sum: { valor: true },
  });
  if (porTipo.length === 0) return null;
  const soma = (tipo: "RECEITA" | "DESPESA") =>
    Number(porTipo.find((p) => p.tipo === tipo)?._sum.valor ?? 0);
  return soma("RECEITA") - soma("DESPESA");
}

export type PendenciasDashboard = {
  agendamentosHoje: number;
  planosSolicitados: number;
  produtosEstoqueBaixo: number;
};

/** Avisos do topo do painel; cada um só conta se o módulo dele está ligado. */
export async function pendenciasDashboard(
  unidadeId: string,
  modulosAtivos: readonly string[],
  agora = new Date(),
): Promise<PendenciasDashboard> {
  const ligado = (id: string) => modulosAtivos.includes(id);
  const hojeKey = toDateKeyBR(agora);
  const inicioHoje = startOfDayBR(hojeKey);
  const inicioAmanha = startOfDayBR(somarDias(hojeKey, 1));
  const [agendamentosHoje, planosSolicitados, produtosEstoqueBaixo] =
    await Promise.all([
      ligado("agenda")
        ? prisma.agendamento.count({
            where: {
              unidadeId,
              dataHoraInicio: { gte: inicioHoje, lt: inicioAmanha },
              status: { in: ["AGUARDANDO", "CONFIRMADO"] },
            },
          })
        : 0,
      ligado("planos")
        ? prisma.planoAssinatura.count({
            where: { unidadeId, status: "PENDENTE" },
          })
        : 0,
      ligado("produtos")
        ? prisma.produto.count({
            where: { unidadeId, ativo: true, estoque: { lte: 3 } },
          })
        : 0,
    ]);
  return { agendamentosHoje, planosSolicitados, produtosEstoqueBaixo };
}
