"use client";

import {
  cancelarReserva,
  fazerCheckin,
  fazerCheckout,
} from "@/actions/tenant/hospedagem";
import { FolhaCurta, PagamentoChips, type FormaPagamento } from "@/components/tenant/agendamento-acoes";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

/** Check-in, check-out e cancelamento de uma estadia. */
export function EstadiaAcoes({
  tenantSlug,
  id,
  hospedado,
  saiu,
  creche,
}: {
  tenantSlug: string;
  id: string;
  hospedado: boolean;
  saiu: boolean;
  creche: boolean;
}) {
  const router = useRouter();
  const [pendente, start] = useTransition();
  const [confirmarCancelar, setConfirmarCancelar] = useState(false);
  const [checkin, setCheckin] = useState(false);

  function rodar(acao: () => Promise<{ success: boolean; message: string }>) {
    start(async () => {
      const r = await acao();
      if (r.success) toast.success(r.message);
      else toast.error(r.message);
      setConfirmarCancelar(false);
      router.refresh();
    });
  }

  if (saiu) {
    return <span className="text-sm font-medium text-aco">{creche ? "Já saiu" : "Check-out feito"}</span>;
  }
  return (
    <div className="flex flex-wrap gap-2">
      {checkin ? (
        <CheckinFolha
          tenantSlug={tenantSlug}
          id={id}
          creche={creche}
          onClose={() => setCheckin(false)}
          onFeito={() => router.refresh()}
        />
      ) : null}
      {!hospedado ? (
        <Button
          type="button"
          size="sm"
          disabled={pendente}
          onClick={() => setCheckin(true)}
        >
          {creche ? "Registrar entrada" : "Fazer check-in"}
        </Button>
      ) : (
        <Button
          type="button"
          size="sm"
          variant="secondary"
          disabled={pendente}
          onClick={() => rodar(() => fazerCheckout(tenantSlug, id))}
        >
          {creche ? "Registrar saída" : "Fazer check-out"}
        </Button>
      )}
      {!hospedado ? (
        confirmarCancelar ? (
          <Button
            type="button"
            size="sm"
            variant="secondary"
            disabled={pendente}
            onClick={() => rodar(() => cancelarReserva(tenantSlug, id))}
          >
            Confirmar cancelamento
          </Button>
        ) : (
          <button
            type="button"
            className="px-2 text-sm font-medium text-aco hover:text-foreground"
            onClick={() => setConfirmarCancelar(true)}
          >
            Cancelar
          </button>
        )
      ) : null}
    </div>
  );
}

/**
 * Check-in = receita da estadia: pede a forma de pagamento (Pix, Dinheiro,
 * Débito, Crédito) antes de lançar, como o "Concluir" dos atendimentos.
 */
export function CheckinFolha({
  tenantSlug,
  id,
  creche,
  onClose,
  onFeito,
}: {
  tenantSlug: string;
  id: string;
  creche: boolean;
  onClose: () => void;
  onFeito: () => void;
}) {
  const [forma, setForma] = useState<FormaPagamento | "">("");
  const [pendente, start] = useTransition();
  return (
    <FolhaCurta
      titulo={creche ? "Registrar entrada" : "Fazer check-in"}
      descricao="A diária entra na receita com a forma de pagamento."
      onClose={onClose}
      rotulo="checkin"
      rodape={
        <button
          type="button"
          disabled={!forma || pendente}
          onClick={() =>
            start(async () => {
              const r = await fazerCheckin(tenantSlug, id, forma);
              if (r.success) toast.success(r.message);
              else toast.error(r.message);
              onFeito();
              onClose();
            })
          }
          className="plataforma-btn-coral h-12 w-full text-base"
        >
          {pendente ? "Salvando…" : creche ? "Confirmar entrada" : "Confirmar check-in"}
        </button>
      }
    >
      <PagamentoChips valor={forma} onChange={setForma} />
    </FolhaCurta>
  );
}
