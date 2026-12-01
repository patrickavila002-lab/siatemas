/**
 * Chefes dentro do painel da unidade: quem vê o quê.
 *
 * - Plano com libera_chefes (lib/central/liberacao) → os chefes leem os dados
 *   reais da unidade (cálculo em código, grátis) e geram (modelo ou busca
 *   paga no Google) SEMPRE na chave da Vellum IA (ANTHROPIC_API_KEY). O negócio
 *   local não conecta chave nem redes; o custo fica gravado para a Vellum IA
 *   (execucoes_skill.custo_micro_usd) e para no "Limite mensal de uso dos
 *   chefes (US$)" do plano, quando preenchido.
 * - Sem plano → os chefes aparecem com exemplo e o aviso de assinar.
 * - Ações sem modelo (Inspetor Rastro buscar no Maps e preencher campos)
 *   usam exigirLiberacaoPainel.
 *
 * O SUPER_ADMIN chega aqui pelo "acessar como cliente": a sessão continua
 * com role SUPER_ADMIN e accountId da conta aberta.
 */
import "server-only";

import type { Session } from "next-auth";

import { chefesLiberados, limiteMensalChefesUsd, planosQueLiberamChefes } from "@/lib/central/liberacao";
import type { AcessoChefes } from "@/lib/chefes/painel/tipos";
import { requireTenantUserAction } from "@/lib/auth-guards";
import { usoDoMes } from "@/lib/skills/execucoes";

export async function acessoChefesPainel(
  session: Session | null,
  accountId: string,
): Promise<AcessoChefes> {
  const admin = session?.user?.role === "SUPER_ADMIN";
  const liberado = admin || (await chefesLiberados(accountId));
  return {
    modo: liberado ? "real" : "exemplo",
    podeGerar: liberado,
    planos: liberado ? [] : await planosQueLiberamChefes(),
  };
}

/** Plano liberado (ou SUPER_ADMIN). accountId da sessão, nunca do cliente. */
export async function exigirLiberacaoPainel(tenantSlug: string) {
  const { session, account } = await requireTenantUserAction(tenantSlug);
  const admin = session.user?.role === "SUPER_ADMIN";
  if (!admin && !(await chefesLiberados(account.id)))
    throw new Error("Para os chefes trabalharem no seu negócio, assine um plano.");
  return { session, account };
}

/**
 * Trava das ações de chefe que chamam a IA (modelo ou Google), na chave da
 * Vellum IA: plano liberado e custo do mês abaixo do limite do plano. O
 * SUPER_ADMIN passa sem limite.
 */
export async function exigirGeracaoPainel(tenantSlug: string) {
  const r = await exigirLiberacaoPainel(tenantSlug);
  if (r.session.user?.role === "SUPER_ADMIN") return r;
  const limite = await limiteMensalChefesUsd(r.account.id);
  if (limite != null) {
    const { custoMicroUsd } = await usoDoMes(r.account.id);
    if (custoMicroUsd >= limite * 1_000_000)
      throw new Error("Os chefes já usaram o limite deste mês do seu plano. Eles voltam no começo do próximo mês.");
  }
  return r;
}
