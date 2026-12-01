"use client";

import {
  listarTemplatesTermo,
  listarTermosCliente,
  previewTermoCliente,
  registrarAceiteTermo,
} from "@/actions/tenant/termos";
import { AssinaturaCanvas } from "@/components/tenant/termos/assinatura-canvas";
import { Button } from "@/components/ui/button";
import { PANEL_SELECT_CLASS } from "@/components/ui/panel-input";
import { PremiumEmptyState } from "@/components/ui/premium-table";
import { formatarDataHora } from "@/lib/format";
import { useCallback, useEffect, useState, useTransition } from "react";
import { toast } from "sonner";

type TermoAceiteItem = {
  id: string;
  titulo: string;
  conteudo: string;
  aceito: boolean;
  assinaturaBase64: string | null;
  aceitoEm: string;
};

export function ClienteTermosTab({
  tenantSlug,
  clienteId,
}: {
  tenantSlug: string;
  clienteId: string;
}) {
  const [aceites, setAceites] = useState<TermoAceiteItem[]>([]);
  const [templates, setTemplates] = useState<Array<{ id: string; titulo: string }>>(
    [],
  );
  const [modo, setModo] = useState<"lista" | "solicitar" | "ver">("lista");
  const [selecionado, setSelecionado] = useState<TermoAceiteItem | null>(null);
  const [termoId, setTermoId] = useState("");
  const [preview, setPreview] = useState<{ titulo: string; conteudo: string } | null>(
    null,
  );
  const [assinatura, setAssinatura] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [pending, startTransition] = useTransition();

  const carregar = useCallback(async () => {
    setCarregando(true);
    const [lista, todos] = await Promise.all([
      listarTermosCliente(tenantSlug, clienteId),
      listarTemplatesTermo(tenantSlug),
    ]);
    setAceites(lista);
    const ativos = todos.filter((item) => item.ativo);
    setTemplates(ativos.map((item) => ({ id: item.id, titulo: item.titulo })));
    setTermoId(ativos[0]?.id ?? "");
    setCarregando(false);
  }, [clienteId, tenantSlug]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  useEffect(() => {
    if (modo !== "solicitar" || !termoId) {
      setPreview(null);
      return;
    }
    void previewTermoCliente(tenantSlug, termoId, clienteId).then(setPreview);
  }, [clienteId, modo, tenantSlug, termoId]);

  if (carregando) {
    return <p className="text-sm text-muted">Carregando termos…</p>;
  }

  if (modo === "solicitar") {
    return (
      <div className="space-y-4">
        <label className="block space-y-1">
          <span className="text-sm font-medium">Termo</span>
          <select
            value={termoId}
            onChange={(event) => {
              setTermoId(event.target.value);
              setAssinatura(null);
            }}
            className={PANEL_SELECT_CLASS}
          >
            {templates.map((item) => (
              <option key={item.id} value={item.id}>
                {item.titulo}
              </option>
            ))}
          </select>
        </label>

        {preview ? (
          <div className="max-h-64 overflow-y-auto whitespace-pre-wrap rounded-2xl border border-border bg-background p-4 text-sm leading-relaxed">
            {preview.conteudo}
          </div>
        ) : null}

        <div className="space-y-2">
          <p className="text-sm font-medium">Aceite presencial</p>
          <AssinaturaCanvas onChange={setAssinatura} />
        </div>

        <button
          type="button"
          disabled
          className="w-full rounded-xl border border-dashed border-border px-4 py-3 text-sm text-muted"
        >
          Aceite remoto (em breve)
        </button>

        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" size="sm" onClick={() => setModo("lista")}>
            Cancelar
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={pending || !assinatura || !termoId}
            onClick={() => {
              if (!assinatura) {
                toast.error("Peça ao cliente para assinar o termo.");
                return;
              }
              startTransition(async () => {
                const result = await registrarAceiteTermo(tenantSlug, {
                  clienteId,
                  termoId,
                  assinaturaBase64: assinatura,
                });
                if (!result.success) {
                  toast.error(result.message);
                  return;
                }
                toast.success(result.message);
                setModo("lista");
                await carregar();
              });
            }}
          >
            {pending ? "Salvando…" : "Confirmar"}
          </Button>
        </div>
      </div>
    );
  }

  if (modo === "ver" && selecionado) {
    return (
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-semibold">{selecionado.titulo}</p>
            <p className="text-sm text-muted">
              Assinado em {formatarDataHora(selecionado.aceitoEm)}
            </p>
          </div>
          <Button type="button" variant="secondary" size="sm" onClick={() => setModo("lista")}>
            Voltar
          </Button>
        </div>
        <div className="whitespace-pre-wrap rounded-2xl border border-border bg-background p-4 text-sm leading-relaxed">
          {selecionado.conteudo}
        </div>
        {selecionado.assinaturaBase64 ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={selecionado.assinaturaBase64}
            alt="Assinatura do cliente"
            className="h-28 w-full rounded-2xl border border-border bg-white object-contain"
          />
        ) : null}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-muted">
          Termos
        </h3>
        <Button type="button" size="sm" onClick={() => setModo("solicitar")}>
          Solicitar aceite
        </Button>
      </div>

      {aceites.length === 0 ? (
        <PremiumEmptyState>
          <p className="font-medium">Nenhum termo assinado ainda</p>
          <p className="mt-1 text-sm text-aco">
            Solicite o aceite com assinatura para proteger o atendimento.
          </p>
        </PremiumEmptyState>
      ) : (
        <ul className="space-y-2">
          {aceites.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => {
                  setSelecionado(item);
                  setModo("ver");
                }}
                className="w-full rounded-2xl border border-border bg-background px-4 py-3 text-left transition-colors hover:border-luz-servico/40"
              >
                <p className="font-semibold">{item.titulo}</p>
                <p className="text-sm text-muted">
                  {item.aceito ? "Assinado" : "Pendente"} · {formatarDataHora(item.aceitoEm)}
                </p>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
