/**
 * Editora Pauta nas Avaliações.
 * - Balança de notas (código, grátis): quantas por nota e quantas ainda sem
 *   resposta, que é o trabalho da Pauta.
 * - Vitória: avaliações boas que chegaram nos últimos 7 dias.
 * - Resposta pronta (skill instagram/ig-reply) só quando o dono toca.
 *
 * SEGURANÇA: accountId e escopo de unidade vêm do servidor.
 */
import "server-only";

import { prisma } from "@/lib/prisma";
import { buildScopeWhere, resolveQueryScope } from "@/lib/unidade-scope";

const DIA_MS = 86_400_000;

export type LinhaNota = { nota: number; total: number; semResposta: number };
export type AvaliacaoNova = { id: string; autor: string; nota: number; criadaEm: string };
export type BalancaNotas = { linhas: LinhaNota[]; media: number | null; novas: AvaliacaoNova[] };

export async function balancaDeNotas(accountId: string): Promise<BalancaNotas> {
  const { scopeId, scopeType } = await resolveQueryScope(accountId);
  const where = buildScopeWhere(scopeId, scopeType);
  const [todas, semResposta, novas] = await Promise.all([
    prisma.avaliacao.groupBy({ by: ["nota"], where, _count: { _all: true } }),
    prisma.avaliacao.groupBy({
      by: ["nota"],
      where: { ...where, OR: [{ resposta: null }, { resposta: "" }] },
      _count: { _all: true },
    }),
    prisma.avaliacao.findMany({
      where: { ...where, nota: { gte: 4 }, criadaEm: { gte: new Date(Date.now() - 7 * DIA_MS) } },
      orderBy: { criadaEm: "desc" },
      take: 3,
      select: { id: true, autorNome: true, nota: true, criadaEm: true },
    }),
  ]);
  const total = new Map(todas.map((g) => [g.nota, g._count._all]));
  const sem = new Map(semResposta.map((g) => [g.nota, g._count._all]));
  const linhas = [5, 4, 3, 2, 1].map((nota) => ({
    nota,
    total: total.get(nota) ?? 0,
    semResposta: sem.get(nota) ?? 0,
  }));
  const n = linhas.reduce((a, l) => a + l.total, 0);
  const soma = linhas.reduce((a, l) => a + l.total * l.nota, 0);
  return {
    linhas,
    media: n ? Math.round((soma / n) * 10) / 10 : null,
    novas: novas.map((a) => ({
      id: a.id,
      autor: a.autorNome.trim().split(/\s+/)[0] || a.autorNome,
      nota: a.nota,
      criadaEm: a.criadaEm.toISOString(),
    })),
  };
}

export function pedidoResposta(d: {
  nomeNegocio: string;
  nicho: string | null;
  autor: string;
  nota: number;
  comentario: string;
}): string {
  const tom =
    d.nota >= 4
      ? "Agradeça de forma específica, citando algo que a pessoa escreveu."
      : "É uma crítica: reconheça o ponto sem se defender, diga o que muda ou convide para conversar no privado. Nada de desculpa genérica.";
  return [
    "Draft the owner's public reply to this one customer review. It is shown under the review on the business's booking site, so treat it like a reply to a comment on the owner's own post.",
    `Negócio: ${d.nomeNegocio}${d.nicho ? ` (${d.nicho.toLowerCase()})` : ""}.`,
    `Quem avaliou: ${d.autor}. Nota: ${d.nota} de 5.`,
    `Comentário: "${d.comentario.slice(0, 1500)}"`,
    "",
    "Regras da resposta:",
    "- Até 50 palavras, primeira pessoa do dono, chamando a pessoa pelo primeiro nome.",
    `- ${tom}`,
    "- Não invente fato, nome de funcionário, promoção ou prazo que não esteja no comentário.",
    "- Sem emoji, sem hashtag.",
  ].join("\n");
}
