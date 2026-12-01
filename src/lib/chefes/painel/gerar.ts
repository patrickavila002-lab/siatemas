/**
 * Geração no painel: o dono tocou, a skill do chefe escreve UM texto pronto.
 *
 * Não passa pelo roteamento do chefe (o código já sabe qual skill e com quais
 * dados): grava a execução SKILL com o nome do chefe (aparece na Central),
 * roda a skill do repositório e passa pelo Revisor. Roda sempre na chave da
 * Vellum IA (custo gravado para a Vellum IA), nunca na do cliente.
 *
 * SEGURANÇA: `accountId` sempre do servidor (sessão do painel).
 */
import "server-only";

import type { Departamento, Prisma } from "@/generated/prisma/client";
import { extrairJson, mensagemDeErro } from "@/lib/chefes/chamar-modelo";
import { revisar } from "@/lib/chefes/revisor";
import { garantirTitulo, limparTitulo, PEDIDO_TITULO_JSON } from "@/lib/chefes/titulo";
import { credencialPlataformaPainel, type Credencial, type OrigemChave } from "@/lib/ia/credencial";
import type { ProvedorIA } from "@/lib/ia/provedores/catalogo";
import { prisma } from "@/lib/prisma";
import {
  concluirExecucao,
  criarExecucao,
  falharExecucao,
  marcarRodando,
} from "@/lib/skills/execucoes";

type Imagem = { base64: string; mediaType: string };

type Executar = (
  skill: string,
  entrada: { texto: string; imagens?: Imagem[]; credencial?: Credencial },
) => Promise<{
  saida: string;
  usoTokens: { entrada: number; saida: number; cacheLeitura: number; cacheEscrita: number };
  modelo: string;
  provedor: ProvedorIA;
  origem: OrigemChave;
}>;

export type PedidoGeracao = {
  accountId: string;
  chefe: string;
  departamento: Departamento;
  repositorio: string;
  skill: string;
  executar: Executar;
  /** Pedido completo para a skill (dados já calculados em código). */
  pedido: string;
  /** O que fica salvo na execução (ex.: clienteId) para achar depois. */
  registro: Record<string, Prisma.InputJsonValue>;
  /** Foto que a skill olha junto (ex.: trabalho do portfólio). */
  imagens?: Imagem[];
};

const FORMATO =
  'Responda SÓ com um JSON, sem texto antes ou depois, sem cercas de código: {"titulo":"...","texto":"..."}. ' +
  `${PEDIDO_TITULO_JSON} ` +
  "Em texto vai só o resultado final, pronto para usar, sem explicação nem aspas. " +
  'Português do Brasil, linguagem simples, sem travessão "—".';

/** Tira título e texto do JSON; se a skill fugir do formato, usa a saída limpa. */
function lerSaida(saida: string): { titulo: string | null; texto: string } {
  try {
    const j = extrairJson(saida) as { titulo?: unknown; texto?: unknown };
    if (typeof j.texto === "string" && j.texto.trim()) {
      return { titulo: limparTitulo(typeof j.titulo === "string" ? j.titulo : null), texto: j.texto.trim() };
    }
  } catch {
    // cai no texto bruto
  }
  return { titulo: null, texto: saida.replace(/^```[a-z]*\n?|```$/g, "").trim() };
}

export async function gerarTextoDoChefe(p: PedidoGeracao): Promise<{ execucaoId: string; texto: string }> {
  const credencial = credencialPlataformaPainel();
  const exec = await criarExecucao({
    accountId: p.accountId,
    departamento: p.departamento,
    chefe: p.chefe,
    tipo: "SKILL",
    repositorio: p.repositorio,
    skill: p.skill,
    entrada: { origem: "painel", ...p.registro, entrada: p.pedido },
  });

  let texto: string;
  try {
    await marcarRodando(p.accountId, exec.id);
    const r = await p.executar(p.skill, { texto: `${p.pedido}\n\n${FORMATO}`, imagens: p.imagens, credencial });
    const lido = lerSaida(r.saida);
    texto = lido.texto;
    if (!texto) throw new Error("A skill respondeu vazio.");
    const u = r.usoTokens;
    await concluirExecucao(p.accountId, exec.id, {
      saida: texto,
      titulo: lido.titulo,
      modelo: r.modelo,
      provedor: r.provedor,
      origem: r.origem,
      tokensEntrada: u.entrada + u.cacheLeitura + u.cacheEscrita,
      tokensSaida: u.saida,
    });
    await garantirTitulo(p.accountId, exec.id, lido.titulo, texto, credencial);
  } catch (e) {
    await falharExecucao(p.accountId, exec.id, mensagemDeErro(e));
    throw e;
  }

  try {
    texto = await revisar(p.accountId, exec.id, texto, credencial);
  } catch (e) {
    console.error(`[chefes/painel] Revisor falhou, texto original: ${mensagemDeErro(e)}`);
  }
  return { execucaoId: exec.id, texto };
}

/** O dono usou o texto (enviou/salvou): a decisão fica aprovada na Central. */
export async function marcarUsado(accountId: string, execucaoId: string): Promise<void> {
  await prisma.execucaoSkill.updateMany({
    where: { id: execucaoId, accountId, tipo: "SKILL" },
    data: { decisao: "APROVADA", decididaEm: new Date() },
  });
}
