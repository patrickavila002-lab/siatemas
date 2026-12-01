"use server";

/**
 * Editora Pauta no Portfólio: legenda de Instagram pronta para um trabalho
 * (skill instagram/ig-caption), olhando a foto do "depois". Gerar só com
 * exigirGeracaoPainel; accountId e unidade da sessão.
 */
import { promises as fs } from "fs";
import { z } from "zod";

import { requireTenantUserAction } from "@/lib/auth-guards";
import { mensagemParaDono } from "@/lib/chefes/chamar-modelo";
import { CHEFES_PAINEL } from "@/lib/chefes/identidade";
import { exigirGeracaoPainel } from "@/lib/chefes/painel/acesso";
import { gerarTextoDoChefe, marcarUsado } from "@/lib/chefes/painel/gerar";
import { SKILLS_REDES_NO_PAINEL, type RespostaGerar } from "@/lib/chefes/painel/tipos";
import { prisma } from "@/lib/prisma";
import { executarSkillInstagram } from "@/lib/skills/instagram/executar";
import { getTenantSiteConfig } from "@/lib/tenant-site-config";
import { buildScopeWhere, resolveDisplayUnidade, resolveQueryScope } from "@/lib/unidade-scope";
import { contentTypeFromUploadPath, resolveUploadDiskPath } from "@/lib/uploads";

const idSchema = z.string().trim().min(1).max(64);
const MAX_FOTO_BYTES = 4 * 1024 * 1024;
const TIPOS_FOTO = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

async function fotoParaSkill(url: string): Promise<{ base64: string; mediaType: string } | null> {
  const disco = resolveUploadDiskPath(url);
  if (!disco) return null;
  const mediaType = contentTypeFromUploadPath(disco);
  if (!TIPOS_FOTO.has(mediaType)) return null;
  try {
    const stat = await fs.stat(disco);
    if (stat.size > MAX_FOTO_BYTES) return null;
    return { base64: (await fs.readFile(disco)).toString("base64"), mediaType };
  } catch {
    return null;
  }
}

export async function gerarLegendaPortfolioAcao(
  tenantSlug: string,
  itemId: string,
): Promise<RespostaGerar<{ execucaoId: string; texto: string }>> {
  try {
    if (!SKILLS_REDES_NO_PAINEL) return { ok: false, erro: "A legenda para o Instagram chega em breve." };
    const { account } = await exigirGeracaoPainel(tenantSlug);
    const id = idSchema.parse(itemId);
    const { scopeId, scopeType } = await resolveQueryScope(account.id);
    const [item, unidade, site] = await Promise.all([
      prisma.portfolioItem.findFirst({
        where: { id, ...buildScopeWhere(scopeId, scopeType) },
        select: {
          titulo: true,
          descricao: true,
          fotoAntes: true,
          fotoDepois: true,
          servico: { select: { nome: true } },
          profissional: { select: { nome: true } },
        },
      }),
      resolveDisplayUnidade(account.id, { nome: account.nome, nicho: account.nicho }),
      getTenantSiteConfig(account.id),
    ]);
    if (!item) return { ok: false, erro: "Trabalho não encontrado nesta unidade." };
    const foto = await fotoParaSkill(item.fotoDepois);
    const cidade = site.cidade || account.cidade || "";
    const pedido = [
      "Write the Instagram caption for this before/after work photo from a small Brazilian beauty/grooming business.",
      `Negócio: ${unidade.nome}${cidade ? ` (${cidade})` : ""}.`,
      item.servico?.nome ? `Serviço: ${item.servico.nome}.` : null,
      item.titulo ? `Título do trabalho: ${item.titulo}.` : null,
      item.descricao ? `Anotação do profissional: ${item.descricao.slice(0, 600)}.` : null,
      item.profissional?.nome ? `Feito por: ${item.profissional.nome}.` : null,
      item.fotoAntes ? "Tem foto de antes e depois." : null,
      foto ? "A foto do depois vai junto: descreva só o que dá para ver nela." : null,
      "",
      "Regras:",
      "- Primeira linha forte (é o que aparece antes do 'mais').",
      "- Corpo curto, um único pedido no fim (agendar pelo link da bio).",
      "- Até 3 hashtags, incluindo a cidade se houver.",
      "- Não invente preço, prazo, produto ou resultado que não esteja nos dados ou na foto. Sem nome de cliente.",
    ]
      .filter((l) => l !== null)
      .join("\n");
    const r = await gerarTextoDoChefe({
      accountId: account.id,
      chefe: CHEFES_PAINEL.pauta.nome,
      departamento: CHEFES_PAINEL.pauta.departamento,
      repositorio: "instagram",
      skill: "ig-caption",
      executar: executarSkillInstagram,
      pedido,
      imagens: foto ? [foto] : undefined,
      registro: { tela: "portfolio", portfolioItemId: id },
    });
    return { ok: true, dados: r };
  } catch (e) {
    console.error("[chefes/portfolio] legenda", e);
    return { ok: false, erro: mensagemParaDono(e, "Não deu para gerar agora.") };
  }
}

/** Legenda copiada: aprovada na Central. */
export async function marcarLegendaUsadaAcao(tenantSlug: string, execucaoId: string): Promise<void> {
  const { account } = await requireTenantUserAction(tenantSlug);
  const id = idSchema.safeParse(execucaoId);
  if (id.success) await marcarUsado(account.id, id.data);
}
