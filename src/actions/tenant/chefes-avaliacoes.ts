"use server";

/**
 * Editora Pauta nas Avaliações: resposta pronta para uma avaliação.
 * Gerar só com exigirGeracaoPainel. accountId e escopo da sessão.
 */
import { z } from "zod";

import { requireTenantUserAction } from "@/lib/auth-guards";
import { mensagemParaDono } from "@/lib/chefes/chamar-modelo";
import { CHEFES_PAINEL } from "@/lib/chefes/identidade";
import { exigirGeracaoPainel } from "@/lib/chefes/painel/acesso";
import { gerarTextoDoChefe, marcarUsado } from "@/lib/chefes/painel/gerar";
import { pedidoResposta } from "@/lib/chefes/painel/pauta-avaliacoes";
import type { RespostaGerar } from "@/lib/chefes/painel/tipos";
import { prisma } from "@/lib/prisma";
import { executarSkillInstagram } from "@/lib/skills/instagram/executar";
import {
  buildScopeWhereWithLegacy,
  resolveDisplayUnidade,
  resolveQueryScope,
} from "@/lib/unidade-scope";

const idSchema = z.string().trim().min(1).max(64);

export async function gerarRespostaAvaliacaoAcao(
  tenantSlug: string,
  avaliacaoId: string,
): Promise<RespostaGerar<{ execucaoId: string; texto: string }>> {
  try {
    const { account } = await exigirGeracaoPainel(tenantSlug);
    const id = idSchema.parse(avaliacaoId);
    const { scopeId, scopeType } = await resolveQueryScope(account.id);
    const avaliacao = await prisma.avaliacao.findFirst({
      where: { id, ...buildScopeWhereWithLegacy(account.id, scopeId, scopeType) },
      select: { id: true, autorNome: true, nota: true, comentario: true },
    });
    if (!avaliacao) return { ok: false, erro: "Avaliação não encontrada nesta unidade." };
    const unidade = await resolveDisplayUnidade(account.id, { nome: account.nome, nicho: account.nicho });
    const r = await gerarTextoDoChefe({
      accountId: account.id,
      chefe: CHEFES_PAINEL.pauta.nome,
      departamento: CHEFES_PAINEL.pauta.departamento,
      repositorio: "instagram",
      skill: "ig-reply",
      executar: executarSkillInstagram,
      pedido: pedidoResposta({
        nomeNegocio: unidade.nome,
        nicho: unidade.nicho,
        autor: avaliacao.autorNome.trim().split(/\s+/)[0] || avaliacao.autorNome,
        nota: avaliacao.nota,
        comentario: avaliacao.comentario,
      }),
      registro: { tela: "avaliacoes", avaliacaoId: avaliacao.id },
    });
    return { ok: true, dados: r };
  } catch (e) {
    console.error("[chefes/avaliacoes] resposta", e);
    return { ok: false, erro: mensagemParaDono(e, "Não deu para gerar agora.") };
  }
}

/** Resposta da Pauta salva: aprovada na Central. */
export async function marcarRespostaUsadaAcao(tenantSlug: string, execucaoId: string): Promise<void> {
  const { account } = await requireTenantUserAction(tenantSlug);
  const id = idSchema.safeParse(execucaoId);
  if (id.success) await marcarUsado(account.id, id.data);
}
