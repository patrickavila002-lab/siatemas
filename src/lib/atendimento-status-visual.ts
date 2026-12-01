import type { CSSProperties } from "react";
import type { StatusVisualAtendimento } from "@/lib/atendimento-status";

/** Barra esquerda sólida (3px) por estado na fila de atendimentos — tokens compartilhados com a Agenda. */
export const ATENDIMENTO_STATUS_STRIPE: Record<StatusVisualAtendimento, string> = {
  AGUARDANDO: "var(--agenda-status-aguardando)",
  HORA_CHEGOU: "var(--agenda-status-aguardando)",
  ATRASADO: "var(--agenda-status-aguardando)",
  EM_ATENDIMENTO: "var(--agenda-status-compareceu)",
  CONCLUIDO: "var(--agenda-status-confirmado)",
  CANCELADO: "var(--agenda-status-cancelado)",
  FALTOU: "var(--agenda-status-cancelado)",
};

/** Variável CSS da barra lateral — usar com a classe `agenda-status-card`. */
export function getAtendimentoStatusCardStyle(
  status: StatusVisualAtendimento,
): CSSProperties {
  return {
    ["--agenda-status-stripe-color" as string]: ATENDIMENTO_STATUS_STRIPE[status],
  };
}
