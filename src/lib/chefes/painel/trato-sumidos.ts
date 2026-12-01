/**
 * Negociador Trato na aba Sumidos (regras da skill closer-skill/win-back):
 * - Detectar é código: ritmo de visitas do cliente, há quantos dias sumiu,
 *   último serviço. Grátis.
 * - Uma tentativa por cliente: se o Trato já mandou e a pessoa não voltou,
 *   ele não insiste (a skill: "never twice").
 * - Vitória: quem voltou (agendou) depois da mensagem do Trato.
 *
 * SEGURANÇA: accountId e escopo de unidade vêm do servidor.
 */
import "server-only";

import { getNomeServicos } from "@/lib/agendamento-servicos";
import { CHEFES_PAINEL } from "@/lib/chefes/identidade";
import { prisma } from "@/lib/prisma";
import { buildScopeWhereWithLegacy, resolveQueryScope } from "@/lib/unidade-scope";

const DIA_MS = 86_400_000;
const JANELA_VITORIA_DIAS = 90;
export const SKILL_WIN_BACK = "win-back";

export type LeituraSumido = {
  primeiroNome: string;
  /** Datas (ISO) das últimas visitas atendidas, da mais antiga à mais nova. */
  visitas: string[];
  ultimoServico: string | null;
  /** Intervalo médio entre visitas, em dias (null com menos de 2 visitas). */
  ritmoDias: number | null;
  diasSumido: number | null;
  /** O Trato já mandou e a pessoa ainda não voltou. */
  jaMandouEm: string | null;
};

export type VitoriaTrato = { clienteId: string; nome: string; voltouEm: string };

async function escopo(accountId: string) {
  const { scopeId, scopeType } = await resolveQueryScope(accountId);
  return buildScopeWhereWithLegacy(accountId, scopeId, scopeType);
}

/** Envios aprovados do Trato (win-back) nos últimos 90 dias, por cliente. */
async function enviosDoTrato(accountId: string, clienteId?: string) {
  const execs = await prisma.execucaoSkill.findMany({
    where: {
      accountId,
      chefe: CHEFES_PAINEL.trato.nome,
      skill: SKILL_WIN_BACK,
      decisao: "APROVADA",
      criadaEm: { gte: new Date(Date.now() - JANELA_VITORIA_DIAS * DIA_MS) },
      ...(clienteId ? { entrada: { path: ["clienteId"], equals: clienteId } } : {}),
    },
    orderBy: { criadaEm: "desc" },
    select: { entrada: true, decididaEm: true, criadaEm: true },
    take: 200,
  });
  const porCliente = new Map<string, Date>();
  for (const e of execs) {
    const id = (e.entrada as { clienteId?: unknown } | null)?.clienteId;
    if (typeof id === "string" && !porCliente.has(id)) porCliente.set(id, e.decididaEm ?? e.criadaEm);
  }
  return porCliente;
}

export async function lerSumido(accountId: string, clienteId: string): Promise<LeituraSumido | null> {
  const where = await escopo(accountId);
  const cliente = await prisma.cliente.findFirst({
    where: { id: clienteId, ...where },
    select: { id: true, nome: true },
  });
  if (!cliente) return null;

  const [atendidos, envios] = await Promise.all([
    prisma.agendamento.findMany({
      where: { ...where, clienteId, status: "COMPARECEU", dataHoraInicio: { lt: new Date() } },
      orderBy: { dataHoraInicio: "desc" },
      take: 8,
      include: { servico: true, itens: { include: { servico: true } } },
    }),
    enviosDoTrato(accountId, clienteId),
  ]);

  const datas = atendidos.map((a) => a.dataHoraInicio).reverse();
  let ritmoDias: number | null = null;
  if (datas.length >= 2) {
    const total = datas[datas.length - 1].getTime() - datas[0].getTime();
    ritmoDias = Math.max(1, Math.round(total / (datas.length - 1) / DIA_MS));
  }
  const ultima = datas[datas.length - 1];
  const enviado = envios.get(clienteId) ?? null;
  // Voltou depois do envio? Então o envio não trava mais (pode tentar de novo no futuro).
  const voltouDepois =
    enviado &&
    (await prisma.agendamento.count({
      where: { ...where, clienteId, dataHoraInicio: { gt: enviado }, status: { not: "CANCELADO" } },
    })) > 0;

  return {
    primeiroNome: cliente.nome.trim().split(/\s+/)[0] || cliente.nome,
    visitas: datas.map((d) => d.toISOString()),
    ultimoServico: atendidos[0] ? getNomeServicos(atendidos[0]) : null,
    ritmoDias,
    diasSumido: ultima ? Math.floor((Date.now() - ultima.getTime()) / DIA_MS) : null,
    jaMandouEm: enviado && !voltouDepois ? enviado.toISOString() : null,
  };
}

/** Quem agendou depois da mensagem do Trato (últimos 90 dias). */
export async function voltaramDepoisDoTrato(accountId: string): Promise<VitoriaTrato[]> {
  const envios = await enviosDoTrato(accountId);
  if (!envios.size) return [];
  const where = await escopo(accountId);
  const ags = await prisma.agendamento.findMany({
    where: {
      ...where,
      clienteId: { in: [...envios.keys()] },
      status: { not: "CANCELADO" },
      dataHoraInicio: { gte: new Date(Date.now() - JANELA_VITORIA_DIAS * DIA_MS) },
    },
    orderBy: { dataHoraInicio: "asc" },
    select: { clienteId: true, dataHoraInicio: true, cliente: { select: { nome: true } } },
  });
  const vitorias = new Map<string, VitoriaTrato>();
  for (const a of ags) {
    const enviado = envios.get(a.clienteId);
    if (!enviado || a.dataHoraInicio <= enviado || vitorias.has(a.clienteId)) continue;
    vitorias.set(a.clienteId, {
      clienteId: a.clienteId,
      nome: a.cliente.nome.trim().split(/\s+/)[0] || a.cliente.nome,
      voltouEm: a.dataHoraInicio.toISOString(),
    });
  }
  return [...vitorias.values()].sort((x, y) => y.voltouEm.localeCompare(x.voltouEm));
}

const NEGOCIO: Record<string, string> = {
  BARBEARIA: "barbearia",
  PETSHOP: "pet shop (o cliente é o tutor; quem é atendido é o pet)",
  ESTETICA: "clínica/estúdio de estética",
};

export function pedidoWinBack(d: {
  nomeNegocio: string;
  nicho: string | null;
  leitura: LeituraSumido;
}): string {
  const l = d.leitura;
  return [
    "Draft a win-back message for this customer of a small Brazilian service business. It goes by WhatsApp, sent by the owner.",
    `Negócio: ${d.nomeNegocio} (${NEGOCIO[d.nicho ?? ""] ?? "negócio de atendimento com hora marcada"}).`,
    `Cliente: ${l.primeiroNome}.`,
    l.ultimoServico ? `Último serviço feito: ${l.ultimoServico}.` : null,
    `Visitas atendidas registradas: ${l.visitas.length}.`,
    l.ritmoDias ? `Costumava voltar a cada ${l.ritmoDias} dias.` : null,
    l.diasSumido !== null ? `Está há ${l.diasSumido} dias sem vir.` : null,
    "",
    "Regras da mensagem:",
    "- Até 45 palavras, tom de conversa de WhatsApp, chamando pelo primeiro nome.",
    "- Um motivo verdadeiro para escrever, tirado só dos dados acima (o serviço de sempre, o tempo). Não invente promoção, desconto, novidade nem horário.",
    "- Termine com uma pergunta simples para agendar e uma saída fácil (se não quiser agora, tudo bem).",
    "- Sem emoji.",
  ]
    .filter((l) => l !== null)
    .join("\n");
}
