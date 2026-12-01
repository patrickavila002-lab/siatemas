"use client";

import {
  responderAvaliacao,
  type AvaliacaoActionState,
  type AvaliacaoItem,
} from "@/actions/tenant/avaliacoes";
import {
  gerarRespostaAvaliacaoAcao,
  marcarRespostaUsadaAcao,
} from "@/actions/tenant/chefes-avaliacoes";
import { SeloChefe, useGerar } from "@/components/chefes/chefe-ui";
import { Button } from "@/components/ui/button";
import { TextareaField } from "@/components/ui/textarea-field";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import { toast } from "sonner";

const initialState: AvaliacaoActionState = {
  success: false,
  message: "",
};

type AvaliacaoRespostaModalProps = {
  tenantSlug: string;
  avaliacao: AvaliacaoItem;
  onClose: () => void;
};

export function AvaliacaoRespostaModal({
  tenantSlug,
  avaliacao,
  onClose,
}: AvaliacaoRespostaModalProps) {
  const router = useRouter();
  const action = responderAvaliacao.bind(null, tenantSlug);
  const [state, formAction, isPending] = useActionState(action, initialState);
  const [resposta, setResposta] = useState(avaliacao.resposta ?? "");
  const [execucaoId, setExecucaoId] = useState<string | null>(null);
  const { gerar, gerando } = useGerar();
  const primeiro = avaliacao.autorNome.trim().split(/\s+/)[0] || avaliacao.autorNome;

  async function escrever() {
    const r = await gerar(() => gerarRespostaAvaliacaoAcao(tenantSlug, avaliacao.id));
    if (r) {
      setResposta(r.texto);
      setExecucaoId(r.execucaoId);
    }
  }

  useEffect(() => {
    if (!state.message) return;

    if (state.success) {
      if (execucaoId) void marcarRespostaUsadaAcao(tenantSlug, execucaoId);
      toast.success(state.message);
      router.refresh();
      onClose();
      return;
    }

    toast.error(state.message);
  }, [state, onClose, router, execucaoId, tenantSlug]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-border bg-surface p-6 shadow-card">
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              Responder avaliação
            </h2>
            <p className="mt-1 text-sm text-muted">
              Avaliação de {avaliacao.autorNome}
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

        <blockquote className="mb-6 rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground">
          {avaliacao.comentario}
        </blockquote>

        <form action={formAction} className="space-y-4">
          <input type="hidden" name="id" value={avaliacao.id} />

          <TextareaField
            id="resposta"
            name="resposta"
            label="Sua resposta"
            placeholder="Agradeça o feedback ou esclareça algum ponto..."
            rows={4}
            value={resposta}
            onChange={(event) => setResposta(event.target.value)}
            error={state.fieldErrors?.resposta?.[0]}
          />

          <div
            data-chefe="pauta"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--chefe-linha)] bg-[var(--chefe-suave)] px-4 py-3"
          >
            <SeloChefe id="pauta" />
            <button
              type="button"
              onClick={escrever}
              disabled={gerando}
              aria-busy={gerando}
              className="min-h-11 rounded-lg border border-[var(--chefe-linha)] bg-surface px-4 text-[15px] font-semibold text-[var(--chefe)] disabled:opacity-70"
            >
              {gerando ? (
                <span className="chefe-gerando">Escrevendo…</span>
              ) : execucaoId ? (
                "Escrever outra"
              ) : (
                `Escrever resposta para ${primeiro}`
              )}
            </button>
          </div>

          <div className="flex gap-3 pt-2">
            <Button type="submit" disabled={isPending}>
              {isPending ? "Salvando..." : "Salvar resposta"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
