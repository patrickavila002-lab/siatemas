/**
 * Gerente Rotina na Agenda (tudo em código, sem modelo):
 * - Para os horários do dia, a fileira das últimas visitas de cada cliente
 *   (veio, faltou, cancelou). Quem já faltou ganha lembrete pronto.
 * - Vitória: faltas dos últimos 30 dias menores que as dos 30 anteriores
 *   (mesmo número que o Gerente Rotina lê na Central).
 *
 * SEGURANÇA: accountId e escopo de unidade vêm do servidor.
 */
import "server-only";

import { prisma } from "@/lib/prisma";
import { buildScopeWhereWithLegacy, resolveQueryScope } from "@/lib/unidade-scope";

const DIA_MS = 86_400_000;
const HISTORICO = 6;

/** C = compareceu, F = faltou, X = cancelou (da mais antiga à mais nova). */
export type PontoHistorico = "C" | "F" | "X";

export type RiscoAgendamento = { historico: PontoHistorico[]; faltas: number };

export type LeituraRotinaDia = {
  porAgendamento: Record<string, RiscoAgendamento>;
  faltas30: number;
  faltasAnteriores30: number;
  /** Horários passados com presença marcada (veio ou faltou) em 60 dias. */
  marcados60: number;
};

export async function lerRotinaDoDia(accountId: string, agendamentoIds: string[]): Promise<LeituraRotinaDia> {
  const { scopeId, scopeType } = await resolveQueryScope(accountId);
  const where = buildScopeWhereWithLegacy(accountId, scopeId, scopeType);
  const agora = new Date();

  const [doDia, faltas30, faltasAnteriores30, marcados60] = await Promise.all([
    agendamentoIds.length
      ? prisma.agendamento.findMany({
          where: { ...where, id: { in: agendamentoIds.slice(0, 200) } },
          select: { id: true, clienteId: true },
        })
      : Promise.resolve([]),
    prisma.agendamento.count({
      where: { ...where, status: "FALTOU", dataHoraInicio: { gte: new Date(agora.getTime() - 30 * DIA_MS), lt: agora } },
    }),
    prisma.agendamento.count({
      where: {
        ...where,
        status: "FALTOU",
        dataHoraInicio: { gte: new Date(agora.getTime() - 60 * DIA_MS), lt: new Date(agora.getTime() - 30 * DIA_MS) },
      },
    }),
    prisma.agendamento.count({
      where: {
        ...where,
        status: { in: ["COMPARECEU", "FALTOU"] },
        dataHoraInicio: { gte: new Date(agora.getTime() - 60 * DIA_MS), lt: agora },
      },
    }),
  ]);

  const clientes = [...new Set(doDia.map((a) => a.clienteId))];
  const passados = clientes.length
    ? await prisma.agendamento.findMany({
        where: {
          ...where,
          clienteId: { in: clientes },
          dataHoraInicio: { lt: agora },
          status: { in: ["COMPARECEU", "FALTOU", "CANCELADO"] },
        },
        orderBy: { dataHoraInicio: "desc" },
        select: { clienteId: true, status: true },
        take: 3000,
      })
    : [];

  const porCliente = new Map<string, PontoHistorico[]>();
  for (const p of passados) {
    const lista = porCliente.get(p.clienteId) ?? [];
    if (lista.length >= HISTORICO) continue;
    lista.push(p.status === "COMPARECEU" ? "C" : p.status === "FALTOU" ? "F" : "X");
    porCliente.set(p.clienteId, lista);
  }

  const porAgendamento: Record<string, RiscoAgendamento> = {};
  for (const a of doDia) {
    const historico = [...(porCliente.get(a.clienteId) ?? [])].reverse();
    porAgendamento[a.id] = { historico, faltas: historico.filter((h) => h === "F").length };
  }
  return { porAgendamento, faltas30, faltasAnteriores30, marcados60 };
}
