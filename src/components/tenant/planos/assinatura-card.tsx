"use client";

import { plural } from "@/lib/plural";
import type { AssinaturaItem } from "@/components/tenant/planos/types";
import styles from "@/components/tenant/planos/planos.module.css";
import { cn } from "@/lib/cn";
import { AvatarIniciais } from "@/components/ui/avatar-iniciais";
import { RowMenu } from "@/components/ui/row-menu";

type AssinaturaCardProps = {
  assinatura: AssinaturaItem;
  onRenovar: () => void;
  onCancelar: () => void;
  onVerUsos: () => void;
};

function statusBadgeClass(status: AssinaturaItem["status"]) {
  if (status === "ATIVA") return styles.badgeAtiva;
  if (status === "VENCIDA") return styles.badgeVencida;
  if (status === "PENDENTE") return styles.badgePendente;
  return styles.badgeCancelada;
}

const STATUS_LABELS: Record<AssinaturaItem["status"], string> = {
  ATIVA: "Ativa",
  VENCIDA: "Vencida",
  CANCELADA: "Cancelada",
  PENDENTE: "Pendente",
};

export function AssinaturaCard({
  assinatura: a,
  onRenovar,
  onCancelar,
  onVerUsos,
}: AssinaturaCardProps) {
  const limite = a.plano.limiteUsos;
  const pctUso =
    limite != null && limite > 0
      ? Math.min(100, Math.round((a.usosConsumidos / limite) * 100))
      : null;
  const pctTempo =
    a.diasRestantes != null && a.plano.duracaoDias > 0
      ? Math.max(0, Math.min(100, Math.round(((a.diasRestantes ?? 0) / a.plano.duracaoDias) * 100)))
      : null;

  const barUsoColor =
    pctUso != null && pctUso >= 80
      ? "var(--planos-warning)"
      : "var(--planos-success)";

  const barTempoColor =
    a.diasRestantes != null && a.diasRestantes < 0
      ? "var(--planos-danger)"
      : a.diasRestantes != null && a.diasRestantes <= 7
        ? "var(--planos-warning)"
        : "var(--planos-success)";

  return (
    <li className="flex items-start gap-4 px-5 py-4 sm:items-center">
      <AvatarIniciais nome={a.cliente.nome} />

      <div className="min-w-0 flex-1 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-semibold text-[var(--foreground)]">{a.cliente.nome}</h3>
          <span className="rounded-full bg-[color-mix(in_srgb,var(--foreground)_7%,transparent)] px-2.5 py-0.5 text-xs font-medium text-foreground">
            {a.plano.nome}
          </span>
          <span
            className={cn(
              statusBadgeClass(a.status),
              "rounded-full px-2.5 py-0.5 text-xs font-semibold",
            )}
          >
            {STATUS_LABELS[a.status]}
          </span>
        </div>

        <div className="space-y-2">
          <div>
            <div className="mb-1 flex justify-between text-xs text-[var(--muted-foreground)]">
              <span>Uso do plano</span>
              <span>
                {limite == null
                  ? "Ilimitado"
                  : `${a.usosConsumidos} de ${limite} usos`}
              </span>
            </div>
            {limite != null ? (
              <div className="h-2 overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--muted-foreground)_15%,var(--card))]">
                <div
                  className="h-full rounded-full transition-all"
                  style={{ width: `${pctUso ?? 0}%`, background: barUsoColor }}
                />
              </div>
            ) : (
              <p className="text-xs text-[var(--planos-success)]">Ilimitado</p>
            )}
          </div>

          <div>
            <div className="mb-1 flex justify-between text-xs text-[var(--muted-foreground)]">
              <span>Validade</span>
              <span
                className={cn(
                  a.diasRestantes != null && a.diasRestantes < 0 && "text-[var(--planos-danger)]",
                )}
              >
                {a.diasRestantes == null
                  ? "—"
                  : a.diasRestantes < 0
                    ? `Venceu há ${Math.abs(a.diasRestantes)} ${plural(Math.abs(a.diasRestantes), "dia", "dias")}`
                    : `${a.diasRestantes} ${plural(a.diasRestantes, "dia restante", "dias restantes")}`}
              </span>
            </div>
            {a.diasRestantes != null ? (
              <div className="h-2 overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--muted-foreground)_15%,var(--card))]">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${a.diasRestantes < 0 ? 100 : pctTempo ?? 0}%`,
                    background: barTempoColor,
                  }}
                />
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {a.status !== "PENDENTE" ? (
        <RowMenu
          itens={[
            ...(a.status === "VENCIDA" || a.status === "ATIVA"
              ? [{ label: "Renovar", onSelect: onRenovar }]
              : []),
            { label: "Ver usos", onSelect: onVerUsos },
            ...(a.status === "ATIVA"
              ? [{ label: "Cancelar", destrutivo: true, onSelect: onCancelar }]
              : []),
          ]}
        />
      ) : null}
    </li>
  );
}
