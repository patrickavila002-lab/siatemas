/**
 * Negociador Trato no Clube: quem já paga avulso mais do que o plano custa.
 * - Detectar é código: para cada plano ativo, soma o que cada cliente sem
 *   assinatura pagou nos serviços do plano numa janela de 2 períodos do
 *   plano e divide por 2 (gasto por período). Quem passa de 90% do preço
 *   do plano é candidato: o plano sai mais barato para ele.
 * - Oferta pronta (skill closer/proposal-writer) só quando o dono toca.
 * - Vitória: quem entrou no clube depois da oferta do Trato.
 *
 * SEGURANÇA: accountId e escopo de unidade vêm do servidor.
 */
import "server-only";

import { CHEFES_PAINEL } from "@/lib/chefes/identidade";
import { prisma } from "@/lib/prisma";
import { buildScopeWhere, buildScopeWhereWithLegacy, resolveQueryScope } from "@/lib/unidade-scope";

const DIA_MS = 86_400_000;
const MAX_JANELA_DIAS = 120;
const LIMIAR = 0.9;
const POR_PLANO = 5;
export const SKILL_OFERTA_CLUBE = "proposal-writer";

export type CandidatoClube = {
  clienteId: string;
  nome: string;
  telefone: string;
  /** Gasto médio por período do plano nos serviços dele. */
  gastoPorPeriodo: number;
  visitas: number;
};

export type VitoriaClube = { clienteId: string; nome: string; plano: string; em: string };

export type LeituraClube = {
  porPlano: Record<string, CandidatoClube[]>;
  vitorias: VitoriaClube[];
};

const centavos = (v: unknown) => Math.round(Number(v ?? 0) * 100);

export async function lerClube(accountId: string): Promise<LeituraClube> {
  const { scopeId, scopeType } = await resolveQueryScope(accountId);
  const where = buildScopeWhere(scopeId, scopeType);
  const legacy = buildScopeWhereWithLegacy(accountId, scopeId, scopeType);

  const planos = await prisma.plano.findMany({
    where: { ...where, ativo: true },
    select: { id: true, nome: true, preco: true, duracaoDias: true, servicos: { select: { servicoId: true } } },
  });
  if (!planos.length) return { porPlano: {}, vitorias: [] };

  const janelaMax = Math.min(MAX_JANELA_DIAS, Math.max(...planos.map((p) => p.duracaoDias * 2)));
  const desde = new Date(Date.now() - janelaMax * DIA_MS);

  const [atendidos, assinantes] = await Promise.all([
    prisma.agendamento.findMany({
      where: { ...legacy, status: "COMPARECEU", dataHoraInicio: { gte: desde, lt: new Date() } },
      select: {
        clienteId: true,
        servicoId: true,
        precoCobrado: true,
        dataHoraInicio: true,
        itens: { select: { servicoId: true, valor: true, cobertoPlano: true, cobertoPacote: true } },
        cliente: { select: { nome: true, telefone: true } },
      },
      take: 8000,
    }),
    prisma.planoAssinatura.findMany({
      where: { ...where, status: { in: ["ATIVA", "PENDENTE"] } },
      select: { clienteId: true },
    }),
  ]);
  const jaNoClube = new Set(assinantes.map((a) => a.clienteId));

  const porPlano: Record<string, CandidatoClube[]> = {};
  for (const p of planos) {
    const servicos = new Set(p.servicos.map((s) => s.servicoId));
    if (!servicos.size) continue;
    const limite = Date.now() - p.duracaoDias * 2 * DIA_MS;
    const soma = new Map<string, { c: number; v: number; nome: string; tel: string }>();
    for (const a of atendidos) {
      if (jaNoClube.has(a.clienteId) || a.dataHoraInicio.getTime() < limite) continue;
      let c = 0;
      if (a.itens.length) {
        for (const i of a.itens) {
          if (servicos.has(i.servicoId) && !i.cobertoPlano && !i.cobertoPacote) c += centavos(i.valor);
        }
      } else if (a.servicoId && servicos.has(a.servicoId)) {
        c = centavos(a.precoCobrado);
      }
      if (!c) continue;
      const atual = soma.get(a.clienteId) ?? { c: 0, v: 0, nome: a.cliente.nome, tel: a.cliente.telefone };
      atual.c += c;
      atual.v += 1;
      soma.set(a.clienteId, atual);
    }
    const preco = centavos(p.preco);
    porPlano[p.id] = [...soma.entries()]
      .map(([clienteId, s]) => ({
        clienteId,
        nome: s.nome,
        telefone: s.tel,
        gastoPorPeriodo: Math.round(s.c / 2) / 100,
        visitas: s.v,
      }))
      .filter((c) => preco > 0 && c.gastoPorPeriodo * 100 >= preco * LIMIAR && c.visitas >= 2)
      .sort((x, y) => y.gastoPorPeriodo - x.gastoPorPeriodo)
      .slice(0, POR_PLANO);
  }

  // Vitória: ofertas do Trato enviadas (aprovadas) seguidas de assinatura.
  const ofertas = await prisma.execucaoSkill.findMany({
    where: {
      accountId,
      chefe: CHEFES_PAINEL.trato.nome,
      skill: SKILL_OFERTA_CLUBE,
      decisao: "APROVADA",
      criadaEm: { gte: new Date(Date.now() - 90 * DIA_MS) },
      entrada: { path: ["tela"], equals: "clube" },
    },
    select: { entrada: true, decididaEm: true, criadaEm: true },
    take: 200,
  });
  const enviadas = new Map<string, Date>();
  for (const o of ofertas) {
    const id = (o.entrada as { clienteId?: unknown } | null)?.clienteId;
    const quando = o.decididaEm ?? o.criadaEm;
    if (typeof id === "string" && (!enviadas.has(id) || enviadas.get(id)! > quando)) enviadas.set(id, quando);
  }
  let vitorias: VitoriaClube[] = [];
  if (enviadas.size) {
    const novas = await prisma.planoAssinatura.findMany({
      where: { ...where, clienteId: { in: [...enviadas.keys()] }, status: { in: ["ATIVA", "PENDENTE"] } },
      select: { clienteId: true, criadoEm: true, plano: { select: { nome: true } }, cliente: { select: { nome: true } } },
      orderBy: { criadoEm: "desc" },
    });
    vitorias = novas
      .filter((a) => a.criadoEm > enviadas.get(a.clienteId)!)
      .map((a) => ({
        clienteId: a.clienteId,
        nome: a.cliente.nome.trim().split(/\s+/)[0] || a.cliente.nome,
        plano: a.plano.nome,
        em: a.criadoEm.toISOString(),
      }));
  }
  return { porPlano, vitorias };
}

const reais = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export function pedidoOfertaClube(d: {
  nomeNegocio: string;
  primeiroNome: string;
  plano: { nome: string; preco: number; duracaoDias: number; limiteUsos: number | null; servicos: string[] };
  gastoPorPeriodo: number;
  visitas: number;
}): string {
  const economia = Math.max(0, d.gastoPorPeriodo - d.plano.preco);
  return [
    "Write a one-message proposal, sent by WhatsApp, offering this customer the business's membership plan. The numbers below are real and already calculated; use only them.",
    `Negócio: ${d.nomeNegocio}.`,
    `Cliente: ${d.primeiroNome}, ${d.visitas} visitas nos últimos ${d.plano.duracaoDias * 2} dias.`,
    `Gasto médio dele a cada ${d.plano.duracaoDias} dias nestes serviços: ${reais(d.gastoPorPeriodo)}.`,
    `Plano: ${d.plano.nome}, ${reais(d.plano.preco)} a cada ${d.plano.duracaoDias} dias, ${d.plano.limiteUsos ? `até ${d.plano.limiteUsos} usos` : "usos ilimitados"}, serviços: ${d.plano.servicos.join(", ")}.`,
    economia > 0 ? `Economia por período: ${reais(economia)}.` : null,
    "",
    "Regras:",
    "- Até 60 palavras, tom de conversa, chamando pelo primeiro nome.",
    "- Mostre a conta simples (o que ele já gasta contra o preço do plano). Nenhum número fora dos dados acima.",
    "- Termine com uma pergunta simples (quer que eu ative?) e uma saída fácil.",
    "- Sem emoji.",
  ]
    .filter((l) => l !== null)
    .join("\n");
}
