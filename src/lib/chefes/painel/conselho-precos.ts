/**
 * Conselho nos Serviços: quanto o tempo de cada serviço custa (método de
 * unit economics da skill founder-skill/founder-cfo, em código, sem modelo).
 *
 *   custo da hora = contas fixas do mês ÷ horas atendidas nos últimos 30 dias
 *   custo do serviço = custo da hora × duração
 *   preço mínimo = custo do serviço ÷ (1 − comissão média paga)
 *
 * Serviço abaixo do mínimo não paga o tempo que ocupa. A sugestão arredonda
 * para cima em R$ 5 e o dono aplica com um toque (ação de preço existente).
 *
 * SEGURANÇA: accountId e escopo de unidade vêm do servidor.
 */
import "server-only";

import { custoDoServico, type CustoServico } from "@/lib/chefes/painel/custo-servico";
import { totalContasFixas } from "@/lib/contas-fixas";
import { prisma } from "@/lib/prisma";
import { buildScopeWhereWithLegacy, resolveQueryScope } from "@/lib/unidade-scope";

const DIA_MS = 86_400_000;
/** Menos horas atendidas que isso em 30 dias: base pequena demais para sugerir. */
const MIN_HORAS = 8;

export type LeituraPrecos =
  | { estado: "sem_contas" }
  | { estado: "poucos_dados"; horas: number }
  | {
      estado: "ok";
      fixos: number;
      horas: number;
      comissaoPct: number;
      custoHora: number;
      porServico: Record<string, CustoServico>;
    };

export async function lerPrecos(accountId: string): Promise<LeituraPrecos | null> {
  const { scopeId, scopeType, unidadeId } = await resolveQueryScope(accountId);
  if (!unidadeId) return null;
  const legacy = buildScopeWhereWithLegacy(accountId, scopeId, scopeType);
  const agora = new Date();

  const [contas, atendidos, servicos] = await Promise.all([
    totalContasFixas(unidadeId),
    prisma.agendamento.findMany({
      where: { ...legacy, status: "COMPARECEU", dataHoraInicio: { gte: new Date(agora.getTime() - 30 * DIA_MS), lt: agora } },
      select: { dataHoraInicio: true, dataHoraFim: true, duracaoTotalMinutos: true, percentualComissaoAplicado: true },
      take: 5000,
    }),
    prisma.servico.findMany({ where: legacy, select: { id: true, duracaoMinutos: true } }),
  ]);
  if (contas.total <= 0) return { estado: "sem_contas" };

  const minutos = atendidos.reduce(
    (a, x) => a + (x.duracaoTotalMinutos ?? Math.max(0, (x.dataHoraFim.getTime() - x.dataHoraInicio.getTime()) / 60000)),
    0,
  );
  const horas = Math.round((minutos / 60) * 10) / 10;
  if (horas < MIN_HORAS) return { estado: "poucos_dados", horas };

  const comissoes = atendidos.map((x) => Number(x.percentualComissaoAplicado ?? NaN)).filter((n) => Number.isFinite(n));
  const comissaoPct = comissoes.length
    ? Math.min(70, Math.round(comissoes.reduce((a, b) => a + b, 0) / comissoes.length))
    : 0;
  const custoHora = Math.round((contas.total / (minutos / 60)) * 100) / 100;

  const porServico: Record<string, CustoServico> = {};
  for (const s of servicos) porServico[s.id] = custoDoServico(custoHora, s.duracaoMinutos, comissaoPct);
  return { estado: "ok", fixos: contas.total, horas, comissaoPct, custoHora, porServico };
}
