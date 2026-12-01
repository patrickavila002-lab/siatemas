"use client";

import type { AgendaDiaItem } from "@/components/tenant/agenda-day-list";
import { PetFichaAtendimento } from "@/components/tenant/pets/pet-ficha-atendimento";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import {
  STATUS_AGENDAMENTO_LABELS,
} from "@/lib/agenda-status";
import { AGENDA_STATUS_STRIPE } from "@/lib/agenda-status-visual";
import { formatarDataCurta } from "@/lib/agenda-date";
import { formatarDuracao, formatarMoeda } from "@/lib/format";
import type { StatusAgendamento } from "@/generated/prisma/client";
import { cn } from "@/lib/cn";
import {
  buildWhatsAppLink,
  normalizarTelefoneWhatsApp,
} from "@/lib/whatsapp";
import {
  MessageCircle,
  Phone,
} from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { toast } from "sonner";

type AgendaDetalheSheetProps = {
  agendamento: AgendaDiaItem | null;
  isPending: boolean;
  onClose: () => void;
  onStatus: (agendamentoId: string, status: StatusAgendamento) => void;
  onRemarcar: (agendamento: AgendaDiaItem) => void;
  /** Abre a confirmação ("Cancelar o horário de…?"). */
  onCancelar: (agendamento: AgendaDiaItem) => void;
  /** Compareceu → folha "Concluir e cobrar". */
  onConcluir: (agendamento: AgendaDiaItem) => void;
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function ProfissionalAvatar({
  nome,
  size = "md",
}: {
  nome: string;
  size?: "md" | "lg";
}) {
  const dim = size === "lg" ? "h-12 w-12 text-sm" : "h-9 w-9 text-xs";

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-semibold",
        dim,
      )}
      style={{
        background:
          "color-mix(in srgb, var(--accent-clientes) 20%, transparent)",
        border:
          "1px solid color-mix(in srgb, var(--accent-clientes) 40%, transparent)",
        color: "var(--accent-clientes)",
      }}
      aria-hidden
    >
      {getInitials(nome)}
    </span>
  );
}

function StatusStripeBadge({ status }: { status: StatusAgendamento }) {
  const color = AGENDA_STATUS_STRIPE[status];

  return (
    <Badge
      className="text-sm font-semibold"
      style={
        {
          ["--status-color" as string]: color,
          background:
            "color-mix(in srgb, var(--status-color) 14%, var(--surface))",
          color: "var(--status-color)",
          border:
            "1px solid color-mix(in srgb, var(--status-color) 22%, var(--border))",
        } as CSSProperties
      }
    >
      {STATUS_AGENDAMENTO_LABELS[status]}
    </Badge>
  );
}

function PlanoBadge() {
  return (
    <Badge
      className="shrink-0 text-sm font-semibold"
      style={{
        background:
          "color-mix(in srgb, var(--status-confirmado) 15%, var(--surface))",
        color: "var(--status-confirmado)",
        border:
          "1px solid color-mix(in srgb, var(--status-confirmado) 22%, var(--border))",
      }}
    >
      Plano
    </Badge>
  );
}

function DetalheRow({
  label,
  value,
  highlight = false,
  children,
}: {
  label: string;
  value?: ReactNode;
  highlight?: boolean;
  children?: ReactNode;
}) {
  return (
    <div className="agenda-detalhe-sheet__row">
      <span className="agenda-detalhe-sheet__row-label">{label}</span>
      <div
        className={cn(
          "agenda-detalhe-sheet__row-value flex flex-col items-end gap-1",
          highlight && "agenda-detalhe-sheet__row-value--highlight",
        )}
      >
        {children ?? value}
      </div>
    </div>
  );
}

function formatarIdCurto(id: string) {
  return id.length > 10 ? id.slice(-8).toUpperCase() : id.toUpperCase();
}

export function AgendaDetalheSheet({
  agendamento,
  isPending,
  onClose,
  onStatus,
  onRemarcar,
  onCancelar,
  onConcluir,
}: AgendaDetalheSheetProps) {
  if (!agendamento) {
    return null;
  }

  const stripeColor = AGENDA_STATUS_STRIPE[agendamento.status];
  const temPlano = agendamento.servicosDetalhe.some((s) => s.cobertoPlano);
  const totalValor = Number(agendamento.precoCobrado);
  const totalExibido =
    temPlano && totalValor === 0 ? formatarMoeda(0) : formatarMoeda(totalValor);

  const podeConfirmar =
    agendamento.status !== "CANCELADO" &&
    agendamento.status !== "COMPARECEU" &&
    agendamento.status !== "CONFIRMADO";
  const podeCompareceu =
    agendamento.status !== "CANCELADO" && agendamento.status !== "COMPARECEU";
  const podeFaltou =
    agendamento.status !== "CANCELADO" && agendamento.status !== "COMPARECEU";
  const podeCancelar =
    agendamento.status !== "CANCELADO" &&
    agendamento.status !== "COMPARECEU";
  const podeRemarcar = agendamento.status !== "CANCELADO";

  const telefoneNormalizado = normalizarTelefoneWhatsApp(
    agendamento.clienteTelefone,
  );
  const whatsAppLink = buildWhatsAppLink(agendamento.clienteTelefone, "");

  function handleWhatsApp() {
    if (!whatsAppLink && !telefoneNormalizado) {
      toast.error("Telefone inválido para abrir o WhatsApp.");
      return;
    }

    const href = whatsAppLink || `https://wa.me/${telefoneNormalizado}`;
    window.open(href, "_blank", "noopener,noreferrer");
  }

  const heroStyle = {
    ["--agenda-status-stripe-color" as string]: stripeColor,
  } as CSSProperties;

  return (
    <Sheet
      open={Boolean(agendamento)}
      onClose={onClose}
      title="Detalhe do agendamento"
      className="agenda-detalhe-sheet-panel"
    >
      <div
        className={cn(
          "agenda-detalhe-sheet",
          agendamento.status === "CANCELADO" && "opacity-60",
        )}
      >
        <div className="flex items-center justify-between gap-3">
          <StatusStripeBadge status={agendamento.status} />
          <span
            className="shrink-0 font-mono text-xs tracking-wide text-muted"
            title={agendamento.id}
          >
            #{formatarIdCurto(agendamento.id)}
          </span>
        </div>

        <section
          aria-label="Ações do horário"
          className="agenda-detalhe-sheet__actions-grid"
        >
          {podeRemarcar ? (
            <Button
              type="button"
              variant="secondary"
              disabled={isPending}
              className="agenda-detalhe-sheet__action agenda-detalhe-sheet__action--remarcar"
              onClick={() => {
                onClose();
                onRemarcar(agendamento);
              }}
            >
              Remarcar
            </Button>
          ) : null}
          {podeCancelar ? (
            <Button
              type="button"
              variant="secondary"
              disabled={isPending}
              className="agenda-detalhe-sheet__action agenda-detalhe-sheet__action--cancelar"
              onClick={() => onCancelar(agendamento)}
            >
              Cancelar
            </Button>
          ) : null}
          {podeCompareceu ? (
            <Button
              type="button"
              variant="secondary"
              disabled={isPending}
              className="agenda-detalhe-sheet__action agenda-detalhe-sheet__action--compareceu"
              onClick={() => onConcluir(agendamento)}
            >
              Compareceu
            </Button>
          ) : null}
          {agendamento.clienteTelefone ? (
            <Button
              type="button"
              variant="secondary"
              className="agenda-detalhe-sheet__action"
              onClick={handleWhatsApp}
            >
              <MessageCircle className="mr-1.5 h-4 w-4" aria-hidden />
              WhatsApp
            </Button>
          ) : null}
        </section>

        <section className="agenda-detalhe-sheet__hero" style={heroStyle}>
          <div className="flex items-start justify-between gap-3">
            <p
              className="text-4xl font-bold leading-none tracking-tight"
              style={{ color: stripeColor }}
            >
              {agendamento.horaInicio}
            </p>
            {temPlano ? <PlanoBadge /> : null}
          </div>
          <p className="mt-2 text-base font-medium capitalize text-foreground">
            {formatarDataCurta(agendamento.dateKey)}
          </p>
          <p className="mt-1 text-sm text-muted">{agendamento.horario}</p>
        </section>

        <section className="agenda-detalhe-sheet__section">
          <h3 className="agenda-detalhe-sheet__section-title">Cliente</h3>
          <div className="flex items-start gap-3">
            <ProfissionalAvatar nome={agendamento.clienteNome} size="lg" />
            <div className="min-w-0 flex-1 space-y-2">
              {agendamento.pet ? (
                <PetFichaAtendimento
                  pet={agendamento.pet}
                  tutorNome={agendamento.clienteNome}
                />
              ) : (
                <p className="text-base font-semibold leading-snug text-foreground">
                  {agendamento.clienteNome}
                </p>
              )}
              {agendamento.clienteTelefone ? (
                <div className="flex flex-wrap items-center gap-2 text-base">
                  <a
                    href={`tel:${agendamento.clienteTelefone.replace(/\D/g, "")}`}
                    className="agenda-detalhe-sheet__contact-link"
                  >
                    <Phone className="h-4 w-4 shrink-0" aria-hidden />
                    <span>{agendamento.clienteTelefone}</span>
                  </a>
                  <button
                    type="button"
                    onClick={handleWhatsApp}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border transition-colors hover:border-[color-mix(in_srgb,var(--agenda-status-confirmado)_35%,var(--border))] hover:bg-[color-mix(in_srgb,var(--agenda-status-confirmado)_10%,var(--surface))]"
                    style={{ color: "var(--agenda-status-confirmado)" }}
                    aria-label={`Abrir WhatsApp de ${agendamento.clienteNome}`}
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden />
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </section>

        <section className="agenda-detalhe-sheet__section">
          <h3 className="agenda-detalhe-sheet__section-title">Dados</h3>
          <DetalheRow label="Profissional">
            <div className="flex items-center justify-end gap-2">
              <span>{agendamento.profissionalNome}</span>
              <ProfissionalAvatar nome={agendamento.profissionalNome} />
            </div>
          </DetalheRow>
          <DetalheRow label="Serviço" value={agendamento.servicoNome} />
          <DetalheRow
            label="Duração"
            value={formatarDuracao(agendamento.servicoDuracaoMinutos)}
          />
          {temPlano ? (
            <DetalheRow label="Plano contratado" value="Incluso no plano" />
          ) : null}
          <DetalheRow label="Total" value={totalExibido} highlight />

          {agendamento.servicosDetalhe.length > 0 ? (
            <div className="mt-3 space-y-2 border-t border-border/70 pt-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                Serviços
              </p>
              <ul className="space-y-2">
                {agendamento.servicosDetalhe.map((servico) => (
                  <li
                    key={servico.id}
                    className="agenda-detalhe-sheet__servico-item"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-foreground">
                          {servico.nome}
                        </p>
                        <p className="mt-0.5 text-sm text-muted">
                          {formatarDuracao(servico.duracaoMinutos)}
                        </p>
                      </div>
                      <p className="shrink-0 text-sm font-semibold text-foreground">
                        {servico.cobertoPlano
                          ? formatarMoeda(0)
                          : formatarMoeda(servico.valor)}
                      </p>
                    </div>
                    <div className="mt-2">
                      <Badge
                        variant={servico.cobertoPlano ? "confirmado" : "neutral"}
                        className="text-xs"
                      >
                        {servico.cobertoPlano ? "Plano" : "Avulso"}
                      </Badge>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>

        {podeConfirmar || podeFaltou ? (
          <section className="flex flex-wrap gap-2">
            {podeConfirmar ? (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={isPending}
                onClick={() => onStatus(agendamento.id, "CONFIRMADO")}
              >
                Confirmar
              </Button>
            ) : null}
            {podeFaltou ? (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={isPending}
                onClick={() => onStatus(agendamento.id, "FALTOU")}
              >
                Faltou
              </Button>
            ) : null}
          </section>
        ) : null}
      </div>
    </Sheet>
  );
}
