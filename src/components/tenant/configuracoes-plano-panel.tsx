"use client";

import { plural } from "@/lib/plural";
import {
  FieldGroupAccordion,
  FieldGroupList,
} from "@/components/tenant/configuracoes-tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatarMoeda } from "@/lib/format";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type RefObject } from "react";
import { toast } from "sonner";

type ConfiguracoesPlanoPanelProps = {
  precosUrl: string;
  plano: {
    statusConta: string;
    statusContaLabel: string;
    trialExpiraEm: string | null;
    diasRestantesTrial: number | null;
    planoNome: string | null;
    planoPreco: string | null;
    subscriptionStatus: string | null;
  };
};

function CancelarAssinaturaModal({
  onConfirm,
  onCancel,
  isPending,
  returnFocusRef,
}: {
  onConfirm: () => void;
  onCancel: () => void;
  isPending: boolean;
  returnFocusRef: RefObject<HTMLButtonElement | null>;
}) {
  const tituloId = useId();
  const descricaoId = useId();
  const painelRef = useRef<HTMLDivElement>(null);
  const isPendingRef = useRef(isPending);
  const onCancelRef = useRef(onCancel);

  isPendingRef.current = isPending;
  onCancelRef.current = onCancel;

  useEffect(() => {
    const focoInicial = painelRef.current?.querySelector<HTMLButtonElement>(
      "[data-cancelar-assinatura-foco-inicial]",
    );
    focoInicial?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !isPendingRef.current) {
        event.preventDefault();
        onCancelRef.current();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    const trigger = returnFocusRef.current;

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      trigger?.focus();
    };
  }, [returnFocusRef]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby={tituloId}
      aria-describedby={descricaoId}
    >
      <div
        ref={painelRef}
        className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-card"
      >
        <h3 id={tituloId} className="text-lg font-semibold text-foreground">
          Cancelar assinatura
        </h3>
        <p
          id={descricaoId}
          className="mt-3 text-sm leading-relaxed text-muted"
        >
          Ao cancelar, a cobrança automática no cartão será encerrada e o acesso
          ao sistema será bloqueado.
        </p>
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <Button
            type="button"
            variant="ghost"
            disabled={isPending}
            onClick={onCancel}
            data-cancelar-assinatura-foco-inicial
          >
            Manter assinatura
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={isPending}
            onClick={() => void onConfirm()}
          >
            {isPending ? "Cancelando…" : "Confirmar cancelamento"}
          </Button>
        </div>
      </div>
    </div>
  );
}

export function ConfiguracoesPlanoPanel({
  precosUrl,
  plano,
}: ConfiguracoesPlanoPanelProps) {
  const router = useRouter();
  const [mostrarCancelamento, setMostrarCancelamento] = useState(false);
  const [cancelando, setCancelando] = useState(false);
  const [accordionAberto, setAccordionAberto] = useState<string | null>(null);
  const cancelarTriggerRef = useRef<HTMLButtonElement>(null);

  const podeCancelar =
    plano.statusConta === "ATIVO" && plano.subscriptionStatus === "ATIVA";

  async function confirmarCancelamento() {
    if (cancelando) return;
    setCancelando(true);
    try {
      const res = await fetch("/api/dashboard/assinatura/cancelar", {
        method: "POST",
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
      };
      if (!res.ok) {
        toast.error(
          data.error?.trim() ||
            "Não foi possível cancelar a assinatura. Tente novamente.",
        );
        return;
      }
      toast.success("Assinatura cancelada.");
      setMostrarCancelamento(false);
      router.refresh();
    } catch {
      toast.error("Erro ao cancelar a assinatura. Tente novamente.");
    } finally {
      setCancelando(false);
    }
  }

  return (
    <div className="space-y-6">
      <FieldGroupList
        openId={accordionAberto}
        onToggle={(id) =>
          setAccordionAberto((current) => (current === id ? null : id))
        }
      >
        <FieldGroupAccordion id="plano-atual" title="Plano atual" isFirst>
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <Badge variant="accent">{plano.statusContaLabel}</Badge>
            </div>

            {plano.planoNome ? (
              <p className="mt-4 text-foreground">
                <span className="font-medium">{plano.planoNome}</span>
                {plano.planoPreco ? (
                  <span className="text-muted">
                    {" "}
                    — {formatarMoeda(plano.planoPreco)}/mês
                  </span>
                ) : null}
              </p>
            ) : (
              <p className="mt-4 text-muted">Nenhum plano ativo vinculado.</p>
            )}

            {plano.statusConta === "TRIAL" && plano.diasRestantesTrial !== null ? (
              <p className="mt-2 text-sm text-muted">
                {plano.diasRestantesTrial > 0
                  ? `${plano.diasRestantesTrial} ${plural(plano.diasRestantesTrial, "dia restante", "dias restantes")} de trial.`
                  : "Período de trial encerrado."}
                {plano.trialExpiraEm ? (
                  <span> Vence em {plano.trialExpiraEm}.</span>
                ) : null}
              </p>
            ) : null}

            {plano.subscriptionStatus ? (
              <p className="mt-2 text-sm text-muted">
                Assinatura: {plano.subscriptionStatus}
              </p>
            ) : null}
          </div>
        </FieldGroupAccordion>

        <FieldGroupAccordion id="plano-gerenciar" title="Gerenciar assinatura" isLast>
          <div className="flex flex-wrap gap-3">
            <Button
              href={precosUrl}
              variant="secondary"
              target="_blank"
              rel="noopener noreferrer"
            >
              Fazer upgrade
            </Button>
            <Button
              href={precosUrl}
              variant="ghost"
              target="_blank"
              rel="noopener noreferrer"
            >
              Fazer downgrade
            </Button>
            {podeCancelar ? (
              <Button
                ref={cancelarTriggerRef}
                type="button"
                variant="ghost"
                onClick={() => setMostrarCancelamento(true)}
                className="text-muted hover:bg-error/5 hover:text-error"
              >
                Cancelar assinatura
              </Button>
            ) : null}
          </div>
        </FieldGroupAccordion>
      </FieldGroupList>

      {mostrarCancelamento ? (
        <CancelarAssinaturaModal
          isPending={cancelando}
          returnFocusRef={cancelarTriggerRef}
          onCancel={() => setMostrarCancelamento(false)}
          onConfirm={() => void confirmarCancelamento()}
        />
      ) : null}
    </div>
  );
}
