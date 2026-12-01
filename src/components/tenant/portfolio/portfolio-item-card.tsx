"use client";

import { RowMenu } from "@/components/ui/row-menu";

import {
  alternarDestaquePortfolio,
  alternarPublicoPortfolio,
  excluirItemPortfolio,
} from "@/actions/tenant/portfolio";
import { PremiumCard } from "@/components/ui/premium-card";
import { Switch } from "@/components/ui/switch";
import { formatarData } from "@/lib/format";
import type { PortfolioItemListagem } from "@/lib/portfolio";
import { Star } from "lucide-react";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";

type PortfolioItemCardProps = {
  tenantSlug: string;
  item: PortfolioItemListagem;
  mostrarCliente?: boolean;
  mostrarSetas?: boolean;
  pending?: boolean;
  onEdit: (item: PortfolioItemListagem) => void;
  onChanged: () => void;
  onMove?: (direcao: "up" | "down") => void;
  /** Editora Pauta: legenda pronta para o Instagram. */
  legenda?: ReactNode;
};

export function PortfolioItemCard({
  tenantSlug,
  item,
  mostrarCliente = false,
  mostrarSetas = false,
  pending = false,
  onEdit,
  onChanged,
  onMove,
  legenda,
}: PortfolioItemCardProps) {
  const [hover, setHover] = useState(false);
  const [busy, setBusy] = useState(false);
  const fotoHover = hover && item.fotoAntes ? item.fotoAntes : item.fotoDepois;

  async function withBusy(fn: () => Promise<{ success: boolean; message: string }>) {
    setBusy(true);
    const result = await fn();
    setBusy(false);
    if (result.success) {
      toast.success(result.message);
      onChanged();
    } else {
      toast.error(result.message);
    }
  }

  return (
    <PremiumCard context="servicos" padding="sm" className="gap-3">
      <button
        type="button"
        className="relative overflow-hidden rounded-xl"
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        onClick={() => onEdit(item)}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={fotoHover}
          alt={item.titulo ?? "Trabalho do portfolio"}
          className="aspect-square w-full object-cover transition-opacity duration-300"
        />
        {item.fotoAntes ? (
          <span className="absolute left-2 top-2 rounded-md bg-black/60 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-white">
            {hover ? "Antes" : "Depois"}
          </span>
        ) : null}
        {item.destaque ? (
          <Star className="absolute right-2 top-2 h-4 w-4 fill-[var(--accent)] text-[var(--accent)]" />
        ) : null}
      </button>

      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-foreground">
          {item.titulo || item.servicoNome || "Sem título"}
        </p>
        <p className="mt-0.5 truncate text-xs text-aco">
          {[item.profissionalNome, formatarData(item.criadoEm)]
            .filter(Boolean)
            .join(" · ")}
        </p>
        {mostrarCliente && item.clienteNome ? (
          <p className="mt-0.5 truncate text-xs text-aco">{item.clienteNome}</p>
        ) : null}
      </div>

      <div className="flex items-center justify-between gap-2">
        <label className="flex items-center gap-2 text-xs text-aco">
          <Switch
            checked={item.publicoOnePage}
            disabled={busy || pending}
            onCheckedChange={(publico) =>
              void withBusy(() =>
                alternarPublicoPortfolio(tenantSlug, item.id, publico),
              )
            }
          />
          Público
        </label>
        <label className="flex items-center gap-2 text-xs text-aco">
          <Switch
            checked={item.destaque}
            disabled={busy || pending || !item.publicoOnePage}
            onCheckedChange={(destaque) =>
              void withBusy(() =>
                alternarDestaquePortfolio(tenantSlug, item.id, destaque),
              )
            }
          />
          Destaque
        </label>
      </div>

      {legenda}

      <div className="flex justify-end">
        <RowMenu
          itens={[
            { label: "Editar", onSelect: () => onEdit(item) },
            ...(mostrarSetas && onMove
              ? [
                  { label: "Subir", disabled: pending, onSelect: () => onMove("up") },
                  { label: "Descer", disabled: pending, onSelect: () => onMove("down") },
                ]
              : []),
            {
              label: "Remover",
              destrutivo: true,
              disabled: busy,
              onSelect: () => {
                if (!window.confirm("Remover este item do portfolio?")) return;
                void withBusy(() => excluirItemPortfolio(tenantSlug, item.id));
              },
            },
          ]}
        />
      </div>
    </PremiumCard>
  );
}
