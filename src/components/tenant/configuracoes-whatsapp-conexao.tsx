"use client";

import { Panel } from "@/components/ui/panel";

import { Button } from "@/components/ui/button";
import { formatarNumeroWhatsAppExibicao } from "@/lib/whatsapp";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

type BaileysEstado = "DESCONECTADO" | "AGUARDANDO_QR" | "CONECTADO";

type WhatsAppStatusResponse = {
  estado: BaileysEstado;
  qrCode: string | null;
  numero: string | null;
  conectadoEm: string | null;
};

type ConfiguracoesWhatsappConexaoProps = {
  tenantSlug: string;
  conexaoInicial: {
    conectado: boolean;
    numero: string | null;
    conectadoEm: string | null;
  };
  onEstadoChange?: (conectado: boolean) => void;
};

function IconBrandWhatsapp({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden
    >
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.435 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
    </svg>
  );
}

function IconCircleCheck({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      <path d="M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0" />
      <path d="M9 12l2 2l4 -4" />
    </svg>
  );
}

function Spinner() {
  return (
    <div
      className="h-8 w-8 animate-spin rounded-full border-2 border-concreto/20 border-t-accent"
      role="status"
      aria-label="Carregando QR Code"
    />
  );
}

const AVISO_LEGAL =
  "Esta integração usa uma conexão não oficial com o WhatsApp. O uso é de responsabilidade do estabelecimento. Em caso de bloqueio do número, a Vellum IA não se responsabiliza.";

function formatarDataConexao(iso: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

function WhatsappDesconectarModal({
  onConfirm,
  onCancel,
  isPending,
}: {
  onConfirm: () => void;
  onCancel: () => void;
  isPending: boolean;
}) {
  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="desconectar-whatsapp-titulo"
    >
      <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-card">
        <h2
          id="desconectar-whatsapp-titulo"
          className="text-lg font-semibold text-foreground"
        >
          Deseja desconectar o WhatsApp?
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          Você precisará escanear o QR Code novamente para reconectar.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            disabled={isPending}
            onClick={onConfirm}
            className="inline-flex items-center justify-center rounded-xl border border-status-cancelado px-5 py-2.5 text-sm font-semibold text-status-cancelado transition-colors hover:bg-status-cancelado/10 disabled:opacity-60"
          >
            {isPending ? "Desconectando..." : "Desconectar"}
          </button>
          <button
            type="button"
            disabled={isPending}
            onClick={onCancel}
            className="rounded-xl px-5 py-2.5 text-sm font-medium text-muted transition-colors hover:text-foreground disabled:opacity-60"
          >
            Cancelar
          </button>
        </div>
      </div>
    </div>
  );
}

export function ConfiguracoesWhatsappConexao({
  tenantSlug,
  conexaoInicial,
  onEstadoChange,
}: ConfiguracoesWhatsappConexaoProps) {
  const [status, setStatus] = useState<WhatsAppStatusResponse>(() => ({
    estado: conexaoInicial.conectado ? "CONECTADO" : "DESCONECTADO",
    qrCode: null,
    numero: conexaoInicial.numero,
    conectadoEm: conexaoInicial.conectadoEm,
  }));
  const [isActing, setIsActing] = useState(false);
  const [showDesconectarModal, setShowDesconectarModal] = useState(false);

  const apiUrl = `/api/tenant/whatsapp?tenant=${encodeURIComponent(tenantSlug)}`;

  const fetchStatus = useCallback(async () => {
    try {
      const response = await fetch(apiUrl);
      if (!response.ok) return;
      const data = (await response.json()) as WhatsAppStatusResponse;
      setStatus(data);
      onEstadoChange?.(data.estado === "CONECTADO");
    } catch {
      // ignora erro de polling
    }
  }, [apiUrl, onEstadoChange]);

  useEffect(() => {
    if (status.estado !== "AGUARDANDO_QR") return;

    void fetchStatus();
    const interval = setInterval(fetchStatus, 2000);
    return () => clearInterval(interval);
  }, [status.estado, fetchStatus]);

  async function handleConectar() {
    setIsActing(true);
    try {
      const response = await fetch(apiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ acao: "conectar" }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        toast.error(
          (data as { error?: string }).error ??
            "Não foi possível iniciar a conexão.",
        );
        return;
      }

      const data = (await response.json()) as WhatsAppStatusResponse;
      setStatus((prev) => ({
        ...prev,
        estado: data.estado,
        qrCode: data.qrCode,
        numero: data.numero,
      }));
      onEstadoChange?.(data.estado === "CONECTADO");
    } catch {
      toast.error("Não foi possível iniciar a conexão.");
    } finally {
      setIsActing(false);
    }
  }

  async function handleDesconectar() {
    setIsActing(true);
    try {
      const response = await fetch(apiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ acao: "desconectar" }),
      });

      if (!response.ok) {
        toast.error("Não foi possível desconectar.");
        return;
      }

      const data = (await response.json()) as WhatsAppStatusResponse;
      setStatus(data);
      onEstadoChange?.(false);
      setShowDesconectarModal(false);
      toast.success("WhatsApp desconectado.");
    } catch {
      toast.error("Não foi possível desconectar.");
    } finally {
      setIsActing(false);
    }
  }

  return (
    <Panel title="Conexão do WhatsApp">

      {status.estado === "DESCONECTADO" ? (
        <div>
          <IconBrandWhatsapp className="h-8 w-8 text-muted" />
          <p
            className="mt-4 text-base font-semibold"
            style={{ color: "var(--color-text-primary)" }}
          >
            WhatsApp não conectado
          </p>
          <p className="mt-1 text-sm text-muted">
            Conecte seu WhatsApp para enviar mensagens automáticas aos clientes
          </p>
          <p className="mt-4 text-xs italic text-muted">{AVISO_LEGAL}</p>
          <div className="mt-5">
            <Button
              type="button"
              onClick={handleConectar}
              disabled={isActing}
            >
              {isActing ? "Conectando..." : "Conectar WhatsApp"}
            </Button>
          </div>
        </div>
      ) : null}

      {status.estado === "AGUARDANDO_QR" ? (
        <div>
          <p
            className="text-base font-semibold"
            style={{ color: "var(--color-text-primary)" }}
          >
            Escaneie o QR Code com seu celular
          </p>
          <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm text-muted">
            <li>Abra o WhatsApp no seu celular</li>
            <li>Toque em Menu (⋮) ou Configurações</li>
            <li>Toque em &quot;Aparelhos conectados&quot;</li>
            <li>Toque em &quot;Conectar um aparelho&quot;</li>
            <li>Aponte a câmera para o código abaixo</li>
          </ol>
          <div className="mt-6 flex justify-center">
            {status.qrCode ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={status.qrCode}
                alt="QR Code para conectar WhatsApp"
                width={256}
                height={256}
                className="h-64 w-64"
                style={{
                  border: "2px solid var(--color-border-secondary)",
                  borderRadius: "var(--border-radius-lg)",
                }}
              />
            ) : (
              <div
                className="flex h-64 w-64 items-center justify-center"
                style={{
                  border: "2px solid var(--color-border-secondary)",
                  borderRadius: "var(--border-radius-lg)",
                }}
              >
                <Spinner />
              </div>
            )}
          </div>
          <p className="mt-4 text-xs italic text-muted">{AVISO_LEGAL}</p>
          <div className="mt-5">
            <Button
              type="button"
              variant="secondary"
              onClick={handleDesconectar}
              disabled={isActing}
            >
              Cancelar
            </Button>
          </div>
        </div>
      ) : null}

      {status.estado === "CONECTADO" ? (
        <div className="rounded-2xl bg-status-confirmado/8 p-6">
          <IconCircleCheck className="h-7 w-7 text-status-confirmado" />
          <p
            className="mt-3 text-base font-semibold"
            style={{ color: "var(--color-text-primary)" }}
          >
            WhatsApp conectado
          </p>
          {status.numero ? (
            <p className="mt-1 text-sm text-foreground">
              {formatarNumeroWhatsAppExibicao(status.numero)}
            </p>
          ) : null}
          {status.conectadoEm ? (
            <p className="mt-1 text-xs text-muted">
              Conectado em {formatarDataConexao(status.conectadoEm)}
            </p>
          ) : null}
          <div className="mt-5">
            <button
              type="button"
              onClick={() => setShowDesconectarModal(true)}
              disabled={isActing}
              className="inline-flex items-center justify-center rounded-xl border border-status-cancelado px-6 py-3 text-sm font-medium text-status-cancelado transition-colors hover:bg-status-cancelado/10 disabled:opacity-60"
            >
              Desconectar
            </button>
          </div>
        </div>
      ) : null}

      {showDesconectarModal ? (
        <WhatsappDesconectarModal
          onConfirm={handleDesconectar}
          onCancel={() => setShowDesconectarModal(false)}
          isPending={isActing}
        />
      ) : null}
    </Panel>
  );
}
