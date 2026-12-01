"use client";

import { Button } from "@/components/ui/button";
import { TextareaField } from "@/components/ui/textarea-field";
import { buildWhatsAppLink } from "@/lib/whatsapp";
import { useState } from "react";
import { toast } from "sonner";

type WhatsAppNotificarModalProps = {
  nome: string;
  telefone: string;
  mensagemInicial: string;
  titulo?: string;
  descricao?: string;
  onClose: () => void;
};

export function WhatsAppNotificarModal({
  nome,
  telefone,
  mensagemInicial,
  titulo = "Notificar via WhatsApp",
  descricao,
  onClose,
}: WhatsAppNotificarModalProps) {
  const [mensagem, setMensagem] = useState(mensagemInicial);

  function handleEnviar() {
    const link = buildWhatsAppLink(telefone, mensagem);

    if (!link) {
      toast.error("Telefone inválido para abrir o WhatsApp.");
      return;
    }

    window.open(link, "_blank", "noopener,noreferrer");
    onClose();
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-card">
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-foreground">{titulo}</h2>
            <p className="mt-1 text-sm text-muted">
              {descricao ??
                `Edite a mensagem e abra o WhatsApp do seu dispositivo para enviar a ${nome}.`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-sm text-muted transition-colors hover:text-foreground"
          >
            Fechar
          </button>
        </div>

        <TextareaField
          id="mensagemWhatsApp"
          name="mensagemWhatsApp"
          label="Mensagem"
          value={mensagem}
          onChange={(event) => setMensagem(event.target.value)}
          required={false}
        />

        <div className="mt-4 flex gap-3">
          <Button type="button" onClick={handleEnviar}>
            Abrir WhatsApp
          </Button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-4 py-2.5 text-sm font-medium text-muted transition-colors hover:text-accent"
          >
            Cancelar
          </button>
        </div>
      </div>
    </div>
  );
}
