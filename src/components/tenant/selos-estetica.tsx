"use client";

import { buscarStatusFichaEstetica } from "@/actions/tenant/anamnese";
import { ClienteAnamneseTab } from "@/components/tenant/anamnese/cliente-anamnese-tab";
import { ClienteTermosTab } from "@/components/tenant/termos/cliente-termos-tab";
import { Sheet } from "@/components/ui/sheet";
import { subSegmentoExigeTermo } from "@/lib/termos-templates-padrao";
import { ClipboardList, FileSignature } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";

/**
 * Selos "Anamnese pendente" / "Termo pendente" no card do atendimento;
 * tocar abre o formulário numa gaveta, sem sair da tela.
 */
export function SelosEstetica({
  tenantSlug,
  clienteId,
  clienteNome,
  subSegmento,
}: {
  tenantSlug: string;
  clienteId: string;
  clienteNome: string;
  subSegmento?: string | null;
}) {
  const [status, setStatus] = useState<{
    temAnamnese: boolean;
    temTermo: boolean;
  } | null>(null);
  const [aberto, setAberto] = useState<"anamnese" | "termos" | null>(null);

  const carregar = useCallback(() => {
    void buscarStatusFichaEstetica(tenantSlug, clienteId).then(setStatus);
  }, [tenantSlug, clienteId]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  if (!status) return null;
  const faltaAnamnese = !status.temAnamnese;
  const faltaTermo = subSegmentoExigeTermo(subSegmento) && !status.temTermo;
  if (!faltaAnamnese && !faltaTermo && !aberto) return null;

  const selo =
    "inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-xs font-semibold text-amber-900 transition-colors hover:bg-amber-500/20 dark:text-amber-100";

  return (
    <>
      <div className="flex flex-wrap gap-1.5 md:justify-end">
        {faltaAnamnese ? (
          <button
            type="button"
            className={selo}
            onClick={() => setAberto("anamnese")}
          >
            <ClipboardList size={13} aria-hidden />
            Anamnese pendente
          </button>
        ) : null}
        {faltaTermo ? (
          <button
            type="button"
            className={selo}
            onClick={() => setAberto("termos")}
          >
            <FileSignature size={13} aria-hidden />
            Termo pendente
          </button>
        ) : null}
      </div>
      {aberto && typeof document !== "undefined"
        ? createPortal(
            <Sheet
              open
              onClose={() => {
                setAberto(null);
                carregar();
              }}
              title={
                aberto === "termos" ? "Termo de consentimento" : "Anamnese"
              }
              description={clienteNome}
            >
              {aberto === "anamnese" ? (
                <ClienteAnamneseTab
                  tenantSlug={tenantSlug}
                  clienteId={clienteId}
                />
              ) : null}
              {aberto === "termos" ? (
                <ClienteTermosTab
                  tenantSlug={tenantSlug}
                  clienteId={clienteId}
                />
              ) : null}
            </Sheet>,
            document.body,
          )
        : null}
    </>
  );
}
