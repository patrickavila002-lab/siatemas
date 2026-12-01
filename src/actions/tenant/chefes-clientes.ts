"use server";

/**
 * Negociador Trato na aba Sumidos. Ler é código (grátis); gerar só com
 * exigirGeracaoPainel (hoje: SUPER_ADMIN). accountId sempre da sessão.
 */
import { z } from "zod";

import { requireTenantUserAction } from "@/lib/auth-guards";
import { chefesLiberados } from "@/lib/central/liberacao";
import { mensagemParaDono } from "@/lib/chefes/chamar-modelo";
import { CHEFES_PAINEL } from "@/lib/chefes/identidade";
import { exigirGeracaoPainel } from "@/lib/chefes/painel/acesso";
import { gerarTextoDoChefe, marcarUsado } from "@/lib/chefes/painel/gerar";
import type { RespostaGerar } from "@/lib/chefes/painel/tipos";
import {
  SKILL_WIN_BACK,
  lerSumido,
  pedidoWinBack,
  type LeituraSumido,
} from "@/lib/chefes/painel/trato-sumidos";
import { executarSkillCloser } from "@/lib/skills/closer/executar";
import { resolveDisplayUnidade } from "@/lib/unidade-scope";

const idSchema = z.string().trim().min(1).max(64);

export async function lerSumidoAcao(tenantSlug: string, clienteId: string): Promise<LeituraSumido | null> {
  const { session, account } = await requireTenantUserAction(tenantSlug);
  const id = idSchema.safeParse(clienteId);
  if (!id.success) return null;
  const pode = session.user?.role === "SUPER_ADMIN" || (await chefesLiberados(account.id));
  if (!pode) return null;
  return lerSumido(account.id, id.data);
}

export async function gerarWinBackAcao(
  tenantSlug: string,
  clienteId: string,
): Promise<RespostaGerar<{ execucaoId: string; texto: string }>> {
  try {
    const { account } = await exigirGeracaoPainel(tenantSlug);
    const id = idSchema.parse(clienteId);
    const leitura = await lerSumido(account.id, id);
    if (!leitura) return { ok: false, erro: "Cliente não encontrado nesta unidade." };
    if (leitura.jaMandouEm) {
      return { ok: false, erro: "O Trato já tentou com esta pessoa. Ele só volta a escrever se ela responder." };
    }
    const unidade = await resolveDisplayUnidade(account.id, { nome: account.nome, nicho: account.nicho });
    const r = await gerarTextoDoChefe({
      accountId: account.id,
      chefe: CHEFES_PAINEL.trato.nome,
      departamento: CHEFES_PAINEL.trato.departamento,
      repositorio: "closer",
      skill: SKILL_WIN_BACK,
      executar: executarSkillCloser,
      pedido: pedidoWinBack({ nomeNegocio: unidade.nome, nicho: unidade.nicho, leitura }),
      registro: { tela: "clientes-sumidos", clienteId: id },
    });
    return { ok: true, dados: r };
  } catch (e) {
    console.error("[chefes/clientes] win-back", e);
    return { ok: false, erro: mensagemParaDono(e, "Não deu para gerar agora.") };
  }
}

/** O dono abriu o WhatsApp com a mensagem do Trato. */
export async function marcarWinBackEnviadoAcao(tenantSlug: string, execucaoId: string): Promise<void> {
  const { account } = await requireTenantUserAction(tenantSlug);
  const id = idSchema.safeParse(execucaoId);
  if (!id.success) return;
  await marcarUsado(account.id, id.data);
}
