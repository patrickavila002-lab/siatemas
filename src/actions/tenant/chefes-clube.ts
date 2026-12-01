"use server";

/**
 * Negociador Trato no Clube: oferta pronta do plano para quem já gasta mais
 * do que ele custa. Gerar só com exigirGeracaoPainel; accountId da sessão.
 */
import { z } from "zod";

import { requireTenantUserAction } from "@/lib/auth-guards";
import { mensagemParaDono } from "@/lib/chefes/chamar-modelo";
import { CHEFES_PAINEL } from "@/lib/chefes/identidade";
import { exigirGeracaoPainel } from "@/lib/chefes/painel/acesso";
import { gerarTextoDoChefe, marcarUsado } from "@/lib/chefes/painel/gerar";
import type { RespostaGerar } from "@/lib/chefes/painel/tipos";
import { SKILL_OFERTA_CLUBE, lerClube, pedidoOfertaClube } from "@/lib/chefes/painel/trato-clube";
import { prisma } from "@/lib/prisma";
import { executarSkillCloser } from "@/lib/skills/closer/executar";
import { buildScopeWhere, resolveDisplayUnidade, resolveQueryScope } from "@/lib/unidade-scope";

const idSchema = z.string().trim().min(1).max(64);

export async function gerarOfertaClubeAcao(
  tenantSlug: string,
  planoId: string,
  clienteId: string,
): Promise<RespostaGerar<{ execucaoId: string; texto: string }>> {
  try {
    const { account } = await exigirGeracaoPainel(tenantSlug);
    const pid = idSchema.parse(planoId);
    const cid = idSchema.parse(clienteId);
    const { scopeId, scopeType } = await resolveQueryScope(account.id);
    const [plano, leitura, unidade] = await Promise.all([
      prisma.plano.findFirst({
        where: { id: pid, ...buildScopeWhere(scopeId, scopeType) },
        select: {
          nome: true,
          preco: true,
          duracaoDias: true,
          limiteUsos: true,
          servicos: { select: { servico: { select: { nome: true } } } },
        },
      }),
      lerClube(account.id),
      resolveDisplayUnidade(account.id, { nome: account.nome, nicho: account.nicho }),
    ]);
    const candidato = leitura.porPlano[pid]?.find((c) => c.clienteId === cid);
    if (!plano || !candidato) return { ok: false, erro: "Esta pessoa não está mais na lista deste plano." };
    const r = await gerarTextoDoChefe({
      accountId: account.id,
      chefe: CHEFES_PAINEL.trato.nome,
      departamento: CHEFES_PAINEL.trato.departamento,
      repositorio: "closer",
      skill: SKILL_OFERTA_CLUBE,
      executar: executarSkillCloser,
      pedido: pedidoOfertaClube({
        nomeNegocio: unidade.nome,
        primeiroNome: candidato.nome.trim().split(/\s+/)[0] || candidato.nome,
        plano: {
          nome: plano.nome,
          preco: Number(plano.preco),
          duracaoDias: plano.duracaoDias,
          limiteUsos: plano.limiteUsos,
          servicos: plano.servicos.map((s) => s.servico.nome),
        },
        gastoPorPeriodo: candidato.gastoPorPeriodo,
        visitas: candidato.visitas,
      }),
      registro: { tela: "clube", planoId: pid, clienteId: cid },
    });
    return { ok: true, dados: r };
  } catch (e) {
    console.error("[chefes/clube] oferta", e);
    return { ok: false, erro: mensagemParaDono(e, "Não deu para gerar agora.") };
  }
}

export async function marcarOfertaEnviadaAcao(tenantSlug: string, execucaoId: string): Promise<void> {
  const { account } = await requireTenantUserAction(tenantSlug);
  const id = idSchema.safeParse(execucaoId);
  if (id.success) await marcarUsado(account.id, id.data);
}
