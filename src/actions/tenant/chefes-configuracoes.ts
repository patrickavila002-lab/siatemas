"use server";

/**
 * Inspetor Rastro nas Configurações: acha o negócio no Google Maps para o
 * dono confirmar "é este?" e preencher endereço, telefone e site com um
 * toque. Sem modelo: basta o plano liberado, não exige chave de IA
 * (exigirLiberacaoPainel). accountId e unidade sempre da sessão.
 */
import { MODELO_CHEFES, mensagemDeErro, mensagemParaDono } from "@/lib/chefes/chamar-modelo";
import { CHEFES_PAINEL } from "@/lib/chefes/identidade";
import { exigirLiberacaoPainel } from "@/lib/chefes/painel/acesso";
import { partesDoEndereco, type EnderecoPartes } from "@/lib/chefes/painel/endereco-google";
import type { RespostaGerar } from "@/lib/chefes/painel/tipos";
import { buscarNegocio } from "@/lib/rastro/busca";
import {
  concluirExecucao,
  criarExecucao,
  falharExecucao,
  marcarRodando,
} from "@/lib/skills/execucoes";
import { getTenantSiteConfig } from "@/lib/tenant-site-config";
import { resolveDisplayUnidade } from "@/lib/unidade-scope";

export type NegocioNoGoogle = {
  nome: string;
  endereco: string | null;
  partes: EnderecoPartes;
  telefone: string | null;
  site: string | null;
  linkMaps: string | null;
  categoria: string | null;
  nota: number | null;
  totalAvaliacoes: number | null;
};

export async function acharNoGoogleAcao(
  tenantSlug: string,
  /** Nome/cidade do formulário (ainda não salvos). Sem isso, usa o que está no banco. */
  busca?: { nome?: string; cidade?: string },
): Promise<RespostaGerar<NegocioNoGoogle | null>> {
  let execId: string | null = null;
  let accountId: string | null = null;
  try {
    const { account } = await exigirLiberacaoPainel(tenantSlug);
    accountId = account.id;
    const [unidade, site] = await Promise.all([
      resolveDisplayUnidade(account.id, { nome: account.nome, nicho: account.nicho }),
      getTenantSiteConfig(account.id),
    ]);
    const nome = (busca?.nome ?? unidade.nome ?? "").trim();
    const cidade = (busca?.cidade ?? site.cidade ?? account.cidade ?? "").trim();
    if (!nome) return { ok: false, erro: "Preencha o nome do negócio para o Rastro procurar no Google." };
    if (!cidade) return { ok: false, erro: "Preencha a cidade para o Rastro procurar no Google." };

    const exec = await criarExecucao({
      accountId: account.id,
      departamento: CHEFES_PAINEL.rastro.departamento,
      chefe: CHEFES_PAINEL.rastro.nome,
      tipo: "CHEFE",
      entrada: { acao: "acharNoGooglePainel", origem: "painel", tela: "configuracoes", nome, cidade },
    });
    execId = exec.id;
    await marcarRodando(account.id, exec.id);
    const { fonte, lugar } = await buscarNegocio(nome, cidade);
    await concluirExecucao(account.id, exec.id, {
      saida: JSON.stringify({ fonte, placeId: lugar?.placeId ?? null }),
      modelo: MODELO_CHEFES,
      tokensEntrada: 0,
      tokensSaida: 0,
    });
    if (!lugar) return { ok: true, dados: null };
    return {
      ok: true,
      dados: {
        nome: lugar.nome,
        endereco: lugar.endereco,
        partes: partesDoEndereco(lugar.endereco),
        telefone: lugar.telefone,
        site: lugar.site,
        linkMaps: lugar.linkMaps,
        categoria: lugar.categoria,
        nota: lugar.nota,
        totalAvaliacoes: lugar.totalAvaliacoes,
      },
    };
  } catch (e) {
    const m = mensagemDeErro(e);
    if (accountId && execId) await falharExecucao(accountId, execId, m).catch(() => {});
    console.error("[chefes/configuracoes] Rastro", e);
    return { ok: false, erro: mensagemParaDono(e, "O Google não respondeu agora. Tente de novo.") };
  }
}
