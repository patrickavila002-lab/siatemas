"use client";

import type {
  ClienteHistoricoItem,
  ClienteHistoricoResumo,
} from "@/actions/tenant/clientes";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PremiumCard } from "@/components/ui/premium-card";
import { PremiumEmptyState } from "@/components/ui/premium-table";
import { ClienteFichaAtalhos } from "@/components/tenant/cliente-ficha-atalhos";
import { ClienteFichaEstetica } from "@/components/tenant/cliente-ficha-estetica";
import { ClientePetsSection } from "@/components/tenant/pets/cliente-pets-section";
import type { ClientePetResumo } from "@/components/tenant/pets/cliente-pets-section";
import { Sheet } from "@/components/ui/sheet";
import {
  STATUS_AGENDAMENTO_LABELS,
  STATUS_AGENDAMENTO_VARIANT,
} from "@/lib/agenda-status";
import { AGENDA_STATUS_STRIPE, getAgendaStatusCardStyle } from "@/lib/agenda-status-visual";
import { ORIGEM_CADASTRO_LABELS } from "@/lib/clientes-segmentacao";
import { cn } from "@/lib/cn";
import { formatarCpf } from "@/lib/cpf";
import { formatarMoeda } from "@/lib/format";
import { resolveTenantHref } from "@/lib/tenant-href";
import {
  buildWhatsAppLink,
  normalizarTelefoneWhatsApp,
} from "@/lib/whatsapp";
import type { StatusAgendamento } from "@/generated/prisma/client";
import {
  CalendarDays,
  Clock3,
  MessageCircle,
  Scissors,
  Wallet,
} from "lucide-react";
import type { ReactNode } from "react";
import { toast } from "sonner";

type ClienteHistoricoSheetProps = {
  basePath: string;
  cliente: {
    id: string;
    nome: string;
    telefone: string;
    cpf: string | null;
    criadoPor: "APP" | "RECEPCAO";
    observacoes: string | null;
  };
  resumo: ClienteHistoricoResumo;
  historico: ClienteHistoricoItem[];
  pets?: ClientePetResumo[];
  tenantSlug?: string;
  nicho?: string | null;
  temAnamnese?: boolean;
  temTermo?: boolean;
  abaInicial?: "historico" | "anamnese" | "termos" | "portfolio";
  onClose: () => void;
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function ProfissionalAvatar({ nome }: { nome: string }) {
  return (
    <span
      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold"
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

function StatusBadge({ status }: { status: StatusAgendamento }) {
  if (status === "AGUARDANDO") {
    return (
      <Badge
        className="shrink-0 text-base"
        style={{
          background:
            "color-mix(in srgb, var(--accent-avaliacoes) 12%, var(--surface))",
          color: "var(--accent-avaliacoes)",
        }}
      >
        {STATUS_AGENDAMENTO_LABELS[status]}
      </Badge>
    );
  }

  if (status === "COMPARECEU") {
    return (
      <Badge
        className="shrink-0 text-base"
        style={{
          background:
            "color-mix(in srgb, var(--accent-clientes) 12%, var(--surface))",
          color: "var(--accent-clientes)",
        }}
      >
        {STATUS_AGENDAMENTO_LABELS[status]}
      </Badge>
    );
  }

  if (status === "FALTOU") {
    return (
      <Badge
        className="shrink-0 text-base"
        style={{
          background: "color-mix(in srgb, var(--error) 12%, var(--surface))",
          color: "var(--error)",
        }}
      >
        {STATUS_AGENDAMENTO_LABELS[status]}
      </Badge>
    );
  }

  return (
    <Badge
      variant={STATUS_AGENDAMENTO_VARIANT[status]}
      className="shrink-0 text-base"
    >
      {STATUS_AGENDAMENTO_LABELS[status]}
    </Badge>
  );
}

function PlanoBadge() {
  return (
    <Badge
      className="shrink-0 text-base"
      style={{
        background:
          "color-mix(in srgb, var(--status-confirmado) 15%, var(--surface))",
        color: "var(--status-confirmado)",
      }}
    >
      Plano
    </Badge>
  );
}

function ResumoStat({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon: ReactNode;
}) {
  return (
    <PremiumCard context="clientes" padding="sm" className="gap-2">
      <div className="flex items-center gap-2 text-muted">
        <span aria-hidden>{icon}</span>
        <span className="text-sm font-medium uppercase tracking-wide">
          {label}
        </span>
      </div>
      <p className="text-base font-bold leading-snug text-foreground">{value}</p>
    </PremiumCard>
  );
}

function HistoricoCard({ item }: { item: ClienteHistoricoItem }) {
  const status = item.status as StatusAgendamento;
  const stripeColor = AGENDA_STATUS_STRIPE[status];

  return (
    <PremiumCard
      context="agenda"
      padding="sm"
      className={cn(
        "agenda-status-card relative gap-3",
        status === "CANCELADO" && "opacity-60",
      )}
      style={getAgendaStatusCardStyle(status)}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <CalendarDays
              className="h-4 w-4 shrink-0"
              style={{ color: stripeColor }}
              aria-hidden
            />
            <p
              className="text-base font-bold leading-none"
              style={{ color: stripeColor }}
            >
              {item.data}
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-base text-muted">
            <Clock3 className="h-4 w-4 shrink-0" aria-hidden />
            <span>{item.horario}</span>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-1.5">
          <StatusBadge status={status} />
          {item.cobertoPlano ? <PlanoBadge /> : null}
        </div>
      </div>

      <p className="text-base font-semibold text-foreground">{item.servicoNome}</p>

      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <ProfissionalAvatar nome={item.profissionalNome} />
          <span className="truncate text-base text-muted">
            {item.profissionalNome}
          </span>
        </div>
        {item.status === "COMPARECEU" ? (
          <p className="shrink-0 text-base font-semibold text-foreground">
            {formatarMoeda(item.precoCobrado)}
          </p>
        ) : null}
      </div>
    </PremiumCard>
  );
}

export function ClienteHistoricoSheet({
  basePath,
  cliente,
  resumo,
  historico,
  pets,
  tenantSlug,
  nicho = null,
  temAnamnese = false,
  temTermo = false,
  abaInicial = "historico",
  onClose,
}: ClienteHistoricoSheetProps) {
  function handleWhatsApp() {
    const link = buildWhatsAppLink(cliente.telefone, "");

    if (!link && !normalizarTelefoneWhatsApp(cliente.telefone)) {
      toast.error("Telefone inválido para abrir o WhatsApp.");
      return;
    }

    const href =
      link ||
      `https://wa.me/${normalizarTelefoneWhatsApp(cliente.telefone)}`;

    window.open(href, "_blank", "noopener,noreferrer");
  }

  const cpfFormatado =
    cliente.cpf && cliente.cpf.trim().length > 0
      ? formatarCpf(cliente.cpf)
      : null;

  const historicoConteudo = (
    <>
      {pets ? (
        <ClientePetsSection
          basePath={basePath}
          clienteId={cliente.id}
          pets={pets}
          compact
        />
      ) : null}

      <section aria-label="Resumo do cliente" className="space-y-3">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-muted">
          Resumo rápido
        </h3>
        <div className="grid grid-cols-2 gap-3">
          <ResumoStat
            label="Total de visitas"
            value={String(resumo.totalVisitas)}
            icon={<CalendarDays className="h-4 w-4" />}
          />
          <ResumoStat
            label="Última visita"
            value={resumo.ultimaVisita ?? "—"}
            icon={<Clock3 className="h-4 w-4" />}
          />
          <ResumoStat
            label="Ticket médio"
            value={
              resumo.totalVisitas > 0
                ? formatarMoeda(resumo.ticketMedio)
                : "—"
            }
            icon={<Wallet className="h-4 w-4" />}
          />
          <ResumoStat
            label="Serviço frequente"
            value={resumo.servicoMaisFrequente ?? "—"}
            icon={<Scissors className="h-4 w-4" />}
          />
        </div>
      </section>

      <section aria-label="Histórico de atendimentos" className="space-y-3">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-muted">
          Histórico
        </h3>
        {historico.length === 0 ? (
          <PremiumEmptyState>
            <p className="text-muted">Nenhum agendamento registrado.</p>
          </PremiumEmptyState>
        ) : (
          <div className="space-y-3">
            {historico.map((item) => (
              <HistoricoCard key={item.id} item={item} />
            ))}
          </div>
        )}
      </section>
    </>
  );

  return (
    <Sheet
      open
      onClose={onClose}
      title={cliente.nome}
      description={cliente.telefone}
    >
      <div className="space-y-6">
        <div className="space-y-1.5 text-base text-muted">
          {cpfFormatado ? <p>CPF: {cpfFormatado}</p> : null}
          <p>Origem: {ORIGEM_CADASTRO_LABELS[cliente.criadoPor]}</p>
          {cliente.observacoes ? (
            <p className="leading-relaxed">{cliente.observacoes}</p>
          ) : null}
          {nicho === "ESTETICA" ? (
            <div className="flex flex-wrap gap-2 pt-1">
              <Badge variant={temAnamnese ? "success" : "warning"}>
                {temAnamnese ? "Anamnese preenchida" : "Sem anamnese"}
              </Badge>
              <Badge variant={temTermo ? "success" : "warning"}>
                {temTermo ? "Termo assinado" : "Pendente"}
              </Badge>
            </div>
          ) : null}
        </div>

        <div className="flex flex-wrap gap-3">
          {tenantSlug ? (
            <ClienteFichaAtalhos
              tenantSlug={tenantSlug}
              clienteId={cliente.id}
              clienteNome={cliente.nome}
              comPacote={nicho === "ESTETICA"}
            />
          ) : null}
          <Button
            href={resolveTenantHref(basePath, `/clientes/${cliente.id}/editar`)}
            variant="secondary"
            size="sm"
          >
            Editar cliente
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={handleWhatsApp}
            className="gap-2"
          >
            <MessageCircle className="h-4 w-4" aria-hidden />
            WhatsApp
          </Button>
        </div>

        {nicho === "ESTETICA" && tenantSlug ? (
          <ClienteFichaEstetica
            tenantSlug={tenantSlug}
            clienteId={cliente.id}
            clienteNome={cliente.nome}
            abaInicial={abaInicial}
            historico={historicoConteudo}
          />
        ) : (
          historicoConteudo
        )}
      </div>
    </Sheet>
  );
}
