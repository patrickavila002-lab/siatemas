/**
 * Liberação dos chefes.
 *
 * Painel da unidade (chefesLiberados): plano pago ativo (ATIVO, ou cancelado
 * com período pago vigente) com plans.libera_chefes; roda na chave da Vellum IA
 * (lib/chefes/painel/acesso).
 *
 * Central, em duas partes:
 * 1. centralLiberada: trial vigente ou plano pago. Sem isso, vê e não gera.
 * 2. Chave de IA do próprio cliente (chaves_ia, testada). Sem ela, gerar abre
 *    "Conecte a sua chave de IA". Sem exceção: a Central nunca usa a chave
 *    da Vellum IA (nem SUPER_ADMIN, nem dev local).
 *
 * `podeGerarChefes` junta as duas partes; só a Central (_lib/sessao) usa.
 */
import "server-only";

import { assinaturaParaEstadoCanonico, estadoContaCanonico } from "@/lib/estado-conta-canonico";
import { temChaveConectada } from "@/lib/ia/credencial";
import { prisma } from "@/lib/prisma";
import { resolverPrecosVigentesEmLote } from "@/lib/resolver-preco-vigente";

/** Plano pago vigente da conta, só se libera os chefes; senão null. */
async function planoComChefes(accountId: string) {
  const [conta, subs] = await Promise.all([
    prisma.account.findUnique({ where: { id: accountId }, select: { status: true, trialExpiraEm: true } }),
    prisma.subscription.findMany({
      where: { accountId },
      include: { plan: true },
      orderBy: { criadaEm: "desc" },
      take: 50,
    }),
  ]);
  if (!conta) return null;
  const { estado } = estadoContaCanonico(conta, subs);
  if (estado !== "ATIVO" && estado !== "CANCELADO_COM_ACESSO") return null;
  const plano = assinaturaParaEstadoCanonico(estado, subs)?.plan;
  return plano?.liberaChefes === true ? plano : null;
}

export async function chefesLiberados(accountId: string): Promise<boolean> {
  return (await planoComChefes(accountId)) !== null;
}

/**
 * Central: usa tudo com trial vigente ou plano pago (estadoContaCanonico com
 * temAcessoGeral). Trial vencido, plano não pago ou conta sem plano (ex.: criada
 * só para comprar uma ferramenta) veem tudo, mas não geram. Compras (projetos,
 * ferramentas, serviços) não passam por aqui.
 */
export async function centralLiberada(accountId: string, agora: Date = new Date()): Promise<boolean> {
  const [conta, subs] = await Promise.all([
    prisma.account.findUnique({ where: { id: accountId }, select: { status: true, trialExpiraEm: true } }),
    prisma.subscription.findMany({
      where: { accountId },
      include: { plan: true },
      orderBy: { criadaEm: "desc" },
      take: 50,
    }),
  ]);
  if (!conta) return false;
  const r = estadoContaCanonico(conta, subs, agora);
  if (!r.temAcessoGeral) return false;
  // Plano marcado no admin como sem Central (libera_chefes = false) não usa.
  const plano = assinaturaParaEstadoCanonico(r.estado, subs, agora)?.plan;
  return plano?.liberaChefes !== false;
}

/**
 * Limite mensal (US$) do custo dos chefes que o plano da conta permite.
 * null = sem limite (campo vazio no admin) ou conta sem plano com chefes.
 */
export async function limiteMensalChefesUsd(accountId: string): Promise<number | null> {
  const limite = (await planoComChefes(accountId))?.limiteUsoChefesUsd;
  return limite == null ? null : Number(limite);
}

/**
 * Central pode gastar modelo agora? `liberado` já calculado por quem chama
 * (evita consultar o plano duas vezes). Só com a chave do próprio cliente:
 * a Central nunca usa a chave da Vellum IA, nem para o SUPER_ADMIN.
 */
export async function podeGerarChefes(accountId: string, opts: { liberado: boolean }): Promise<boolean> {
  if (!opts.liberado) return false;
  return temChaveConectada(accountId);
}

export type PlanoChefes = { id: string; nome: string; descricao: string; preco: number; precoOriginal: number };

/** Planos à venda que liberam os chefes (para o aviso "assine um plano"), com o preço vigente. */
export async function planosQueLiberamChefes(): Promise<PlanoChefes[]> {
  const planos = await prisma.plan.findMany({
    where: { ativo: true, oculto: false, liberaChefes: true },
    orderBy: { preco: "asc" },
    select: {
      id: true,
      nome: true,
      descricao: true,
      preco: true,
      precoPromocional: true,
      precoPromocionalInicio: true,
      precoPromocionalFim: true,
    },
  });
  const precos = await resolverPrecosVigentesEmLote("PLANO", planos);
  return planos.map((p) => {
    const v = precos.get(p.id);
    const original = Number(p.preco);
    return { id: p.id, nome: p.nome, descricao: p.descricao, preco: v?.precoFinal ?? original, precoOriginal: v?.precoOriginal ?? original };
  });
}
