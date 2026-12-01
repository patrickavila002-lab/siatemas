"use client";

import type { AgendaActionState } from "@/actions/tenant/agenda";
import { buildWhatsAppLink } from "@/lib/whatsapp";
import {
  montarMensagemWhatsAppAgendamento,
  type WhatsAppTemplatesConfig,
} from "@/lib/whatsapp-templates";
import { toast } from "sonner";

type AgendaWhatsappOutcomeHandlers = {
  onClose: () => void;
  onRefresh: () => void;
  templates: WhatsAppTemplatesConfig;
  successMessage?: string;
};

/** Processa feedback de WhatsApp após ação da agenda e fecha o modal em seguida. */
export function processAgendaWhatsappOutcome(
  state: AgendaActionState,
  {
    onClose,
    onRefresh,
    templates,
    successMessage = "Agendamento confirmado",
  }: AgendaWhatsappOutcomeHandlers,
): void {
  const envio = state.whatsappEnvio;

  onRefresh();
  toast.success(successMessage);

  if (envio?.sucesso) {
    toast.success("Cliente avisado");
  } else {
    let action: { label: string; onClick: () => void } | undefined;

    if (state.whatsapp) {
      const mensagem = montarMensagemWhatsAppAgendamento(
        state.whatsapp.tipo,
        templates,
        state.whatsapp.dados,
      );
      const link = buildWhatsAppLink(state.whatsapp.dados.telefone, mensagem);

      if (link) {
        action = {
          label: "Abrir WhatsApp",
          onClick: () => window.open(link, "_blank", "noopener,noreferrer"),
        };
      }
    }

    toast.warning("Avise o cliente manualmente", {
      duration: 8000,
      action,
    });
  }

  // Don't return this timer as effect cleanup — a re-render would cancel close.
  window.setTimeout(onClose, 1600);
}
