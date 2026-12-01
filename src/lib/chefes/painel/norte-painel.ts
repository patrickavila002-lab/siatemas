/**
 * Norte no Painel: escolhe, em código, a UMA ação da semana que mais vale em
 * dinheiro, entre o que os chefes já acham nas telas deles. Cada candidata
 * leva o valor estimado, o chefe dono e o link para a tela onde o trabalho
 * já está pronto. Sem modelo.
 *
 *   sumidos       → nº de sumidos × ticket médio          (Trato, Clientes)
 *   clube         → preço do plano × quem já paga mais    (Trato, Clube)
 *   preço         → (sugerido − preço) × usos em 30 dias  (Conselho, Serviços)
 *   faltas        → faltas em 30 dias × ticket médio      (Rotina, Agenda)
 *   avaliações    → sem valor em R$, entra só se não houver outra
 *
 * Sem nenhuma ação em R$, o Norte aponta o PASSO que mais destrava os outros
 * chefes: o dado que falta e que libera mais chefes (empate: ordem da lista).
 *
 * SEGURANÇA: accountId e escopo de unidade vêm do servidor.
 */
import "server-only";

import type { IdChefe } from "@/lib/chefes/identidade";
import { lerPrecos } from "@/lib/chefes/painel/conselho-precos";
import { totalContasFixas } from "@/lib/contas-fixas";
import { lerClube } from "@/lib/chefes/painel/trato-clube";
import { voltaramDepoisDoTrato } from "@/lib/chefes/painel/trato-sumidos";
import { prisma } from "@/lib/prisma";
import { buildScopeWhere, buildScopeWhereWithLegacy, resolveQueryScope } from "@/lib/unidade-scope";

const DIA_MS = 86_400_000;

export type CandidataNorte = {
  chave: "sumidos" | "clube" | "preco" | "faltas" | "avaliacoes";
  chefe: IdChefe;
  titulo: string;
  /** Valor estimado em R$ (0 quando não se mede em dinheiro). */
  valor: number;
  /** Como o valor foi calculado, em uma linha. */
  conta: string;
  acao: string;
  /** Caminho dentro do painel (resolvido na tela). */
  caminho: string;
};

/** O dado que falta, com os chefes que ele libera. */
export type PassoNorte = {
  chave: "atendimentos" | "servicos" | "contas" | "clube" | "portfolio" | "avaliacoes" | "em_dia";
  titulo: string;
  texto: string;
  acao: string;
  caminho: string;
  destrava: IdChefe[];
};

export type LeituraNorte = {
  candidatas: CandidataNorte[];
  /** Quando nenhuma candidata vale R$: o passo que mais destrava. */
  passo: PassoNorte | null;
  vitorias: string[];
};

type Faltas = {
  atendimentos: boolean;
  servicos: boolean;
  contas: boolean;
  clube: boolean;
  portfolio: boolean;
  avaliacoes: boolean;
};

/** Passos na ordem de desempate; ganha o que destrava mais chefes. */
export function passoQueMaisDestrava(f: Faltas): PassoNorte {
  const passos: Array<PassoNorte & { falta: boolean }> = [
    {
      chave: "atendimentos",
      falta: f.atendimentos,
      titulo: "Registre seus atendimentos",
      texto: "Com eles o Trato acha quem sumiu, o Conselho calcula a sua hora e a Rotina vê quem costuma faltar.",
      acao: "Registrar atendimentos",
      caminho: "/atendimentos",
      destrava: ["trato", "conselho", "rotina"],
    },
    {
      chave: "servicos",
      falta: f.servicos,
      titulo: "Cadastre seus serviços com preço",
      texto: "Com o preço de cada um, o Conselho diz se ele paga o tempo e o Trato monta o clube.",
      acao: "Cadastrar serviços",
      caminho: "/catalogo?tab=servicos",
      destrava: ["conselho", "trato"],
    },
    {
      chave: "contas",
      falta: f.contas,
      titulo: "Cadastre suas contas fixas",
      texto: "Aluguel, luz, internet: com elas o Conselho diz se cada serviço dá lucro.",
      acao: "Cadastrar contas fixas",
      caminho: "/financeiro",
      destrava: ["conselho"],
    },
    {
      chave: "clube",
      falta: f.clube,
      titulo: "Crie um plano no clube",
      texto: "O Trato mostra quem já gasta mais avulso do que o plano custa, com a oferta pronta.",
      acao: "Criar plano",
      caminho: "/clube",
      destrava: ["trato"],
    },
    {
      chave: "portfolio",
      falta: f.portfolio,
      titulo: "Coloque um trabalho no portfólio",
      texto: "Com a foto do depois, a Pauta escreve a legenda para o Instagram.",
      acao: "Abrir portfólio",
      caminho: "/catalogo?tab=portfolio",
      destrava: ["pauta"],
    },
    {
      chave: "avaliacoes",
      falta: f.avaliacoes,
      titulo: "Cadastre as avaliações que você já recebeu",
      texto: "A Pauta escreve a resposta de cada uma.",
      acao: "Cadastrar avaliação",
      caminho: "/avaliacoes/novo",
      destrava: ["pauta"],
    },
  ];
  let melhor: (typeof passos)[number] | null = null;
  for (const p of passos) {
    if (p.falta && (!melhor || p.destrava.length > melhor.destrava.length)) melhor = p;
  }
  if (!melhor) {
    return {
      chave: "em_dia",
      titulo: "Nada parado por enquanto",
      texto: "Os chefes leem a agenda todo dia. Quando acharem dinheiro parado, a ação aparece aqui.",
      acao: "Abrir a agenda",
      caminho: "/agenda",
      destrava: [],
    };
  }
  return {
    chave: melhor.chave,
    titulo: melhor.titulo,
    texto: melhor.texto,
    acao: melhor.acao,
    caminho: melhor.caminho,
    destrava: melhor.destrava,
  };
}

const reais = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

async function seguro<T>(f: () => Promise<T>, padrao: T): Promise<T> {
  try {
    return await f();
  } catch (e) {
    console.error("[chefes/norte-painel]", e);
    return padrao;
  }
}

/** Atendimentos por serviço em 30 dias: pelos itens; agendamento antigo sem itens, pelo servicoId. */
async function usosPorServico(
  legacy: ReturnType<typeof buildScopeWhereWithLegacy>,
  desde: Date,
  ate: Date,
): Promise<Map<string, number>> {
  const filtro = { ...legacy, status: "COMPARECEU" as const, dataHoraInicio: { gte: desde, lt: ate } };
  const [itens, antigos] = await Promise.all([
    prisma.agendamentoItem.groupBy({ by: ["servicoId"], where: { agendamento: filtro }, _count: { _all: true } }),
    prisma.agendamento.groupBy({
      by: ["servicoId"],
      where: { ...filtro, itens: { none: {} }, servicoId: { not: null } },
      _count: { _all: true },
    }),
  ]);
  const m = new Map<string, number>();
  for (const g of itens) m.set(g.servicoId, (m.get(g.servicoId) ?? 0) + g._count._all);
  for (const g of antigos) if (g.servicoId) m.set(g.servicoId, (m.get(g.servicoId) ?? 0) + g._count._all);
  return m;
}

export async function lerNorte(
  accountId: string,
  sumidos: { total: number; dias: number },
): Promise<LeituraNorte> {
  const { scopeId, scopeType, unidadeId } = await resolveQueryScope(accountId);
  const where = buildScopeWhere(scopeId, scopeType);
  const legacy = buildScopeWhereWithLegacy(accountId, scopeId, scopeType);
  const agora = new Date();
  const ha30 = new Date(agora.getTime() - 30 * DIA_MS);

  const [ticket, faltas30, semResposta, clube, precos, usos, voltaram] = await Promise.all([
    prisma.agendamento.aggregate({
      where: { ...legacy, status: "COMPARECEU", dataHoraInicio: { gte: new Date(agora.getTime() - 90 * DIA_MS), lt: agora } },
      _avg: { precoCobrado: true },
      _count: { _all: true },
    }),
    prisma.agendamento.count({ where: { ...legacy, status: "FALTOU", dataHoraInicio: { gte: ha30, lt: agora } } }),
    prisma.avaliacao.count({ where: { ...where, OR: [{ resposta: null }, { resposta: "" }] } }),
    seguro(() => lerClube(accountId), { porPlano: {}, vitorias: [] }),
    seguro(() => lerPrecos(accountId), null),
    usosPorServico(legacy, ha30, agora),
    seguro(() => voltaramDepoisDoTrato(accountId), []),
  ]);
  const ticketMedio = Math.round(Number(ticket._avg.precoCobrado ?? 0));

  const c: CandidataNorte[] = [];
  if (sumidos.total > 0 && ticketMedio > 0) {
    c.push({
      chave: "sumidos",
      chefe: "trato",
      titulo: `Chamar de volta ${sumidos.total} ${sumidos.total === 1 ? "cliente sumido" : "clientes sumidos"}`,
      valor: sumidos.total * ticketMedio,
      conta: `${sumidos.total} sem vir há ${sumidos.dias}+ dias × ticket médio de ${reais(ticketMedio)}`,
      acao: "Abrir os sumidos",
      caminho: "/clientes?aba=sumidos",
    });
  }

  const precoPorPlano = new Map<string, number>();
  if (Object.keys(clube.porPlano).length) {
    const planos = await prisma.plano.findMany({
      where: { ...where, id: { in: Object.keys(clube.porPlano) } },
      select: { id: true, preco: true },
    });
    for (const p of planos) precoPorPlano.set(p.id, Number(p.preco));
  }
  const melhorPorCliente = new Map<string, number>();
  for (const [planoId, lista] of Object.entries(clube.porPlano)) {
    for (const k of lista) {
      const v = precoPorPlano.get(planoId) ?? 0;
      melhorPorCliente.set(k.clienteId, Math.max(melhorPorCliente.get(k.clienteId) ?? 0, v));
    }
  }
  if (melhorPorCliente.size) {
    const total = [...melhorPorCliente.values()].reduce((a, b) => a + b, 0);
    c.push({
      chave: "clube",
      chefe: "trato",
      titulo: `Oferecer o clube a ${melhorPorCliente.size} ${melhorPorCliente.size === 1 ? "cliente que já paga" : "clientes que já pagam"} mais avulso`,
      valor: Math.round(total),
      conta: `receita fixa por período se ${melhorPorCliente.size === 1 ? "ele entrar" : "todos entrarem"}`,
      acao: "Ver no Clube",
      caminho: "/clube",
    });
  }

  if (precos?.estado === "ok") {
    const usosPor = usos;
    const servicos = await prisma.servico.findMany({
      where: { ...legacy, ativo: true, id: { in: Object.keys(precos.porServico) } },
      select: { id: true, preco: true },
    });
    let ganho = 0;
    let n = 0;
    for (const s of servicos) {
      const conta = precos.porServico[s.id];
      const preco = Number(s.preco);
      if (!conta || preco <= 0 || preco >= conta.minimo) continue;
      n += 1;
      ganho += (conta.sugerido - preco) * (usosPor.get(s.id) ?? 0);
    }
    if (n > 0) {
      c.push({
        chave: "preco",
        chefe: "conselho",
        titulo: `Ajustar ${n} ${n === 1 ? "serviço que não paga" : "serviços que não pagam"} o próprio tempo`,
        valor: Math.round(ganho),
        conta: "diferença para o preço mínimo × atendimentos dos últimos 30 dias",
        acao: "Ver nos Serviços",
        caminho: "/catalogo",
      });
    }
  }

  if (faltas30 > 0 && ticketMedio > 0) {
    c.push({
      chave: "faltas",
      chefe: "rotina",
      titulo: `Lembrar quem costuma faltar (${faltas30} ${faltas30 === 1 ? "falta" : "faltas"} em 30 dias)`,
      valor: faltas30 * ticketMedio,
      conta: `${faltas30} horários vazios × ticket médio de ${reais(ticketMedio)}`,
      acao: "Abrir a agenda",
      caminho: "/agenda",
    });
  }

  if (semResposta > 0) {
    c.push({
      chave: "avaliacoes",
      chefe: "pauta",
      titulo: `Responder ${semResposta} ${semResposta === 1 ? "avaliação" : "avaliações"}`,
      valor: 0,
      conta: "quem lê o seu site vê se você responde",
      acao: "Abrir avaliações",
      caminho: "/avaliacoes",
    });
  }

  c.sort((a, b) => b.valor - a.valor);

  // Nenhuma ação em R$: o Norte aponta o dado que falta e que mais destrava.
  let passo: PassoNorte | null = null;
  if (!c.some((x) => x.valor > 0)) {
    const [servicosComPreco, contas, planos, portfolio, avaliacoes] = await Promise.all([
      prisma.servico.count({ where: { ...legacy, ativo: true, preco: { gt: 0 } } }),
      unidadeId ? totalContasFixas(unidadeId) : Promise.resolve({ quantidade: 0, total: 0 }),
      prisma.plano.count({ where }),
      unidadeId ? prisma.portfolioItem.count({ where: { accountId, unidadeId } }) : Promise.resolve(0),
      prisma.avaliacao.count({ where }),
    ]);
    passo = passoQueMaisDestrava({
      atendimentos: ticket._count._all === 0,
      servicos: servicosComPreco === 0,
      contas: contas.quantidade === 0,
      clube: planos === 0,
      portfolio: portfolio === 0,
      avaliacoes: avaliacoes === 0,
    });
    // Tudo cadastrado e ainda sem R$: vale a ação sem valor (ex.: responder).
    if (passo.chave === "em_dia" && c.length) passo = null;
  }

  const vitorias: string[] = [];
  if (voltaram.length) vitorias.push(`${voltaram.length} ${voltaram.length === 1 ? "voltou" : "voltaram"} depois da mensagem do Trato`);
  if (clube.vitorias.length) vitorias.push(`${clube.vitorias.length} ${clube.vitorias.length === 1 ? "entrou" : "entraram"} no clube depois da oferta`);
  return { candidatas: c.slice(0, 4), passo, vitorias };
}
