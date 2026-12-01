"use client";

import {
  toggleContaRecorrenteAtivo,
  type ContaRecorrenteItem,
} from "@/actions/tenant/financeiro";
import { FinanceiroContaRecorrenteModal } from "@/components/tenant/financeiro-conta-recorrente-modal";
import styles from "@/components/tenant/financeiro.module.css";
import { Button } from "@/components/ui/button";
import { formatarMoeda } from "@/lib/format";
import { cn } from "@/lib/cn";
import { EmptyState } from "@/components/ui/empty-state";
import { Panel } from "@/components/ui/panel";
import {
  Calendar,
  MoreVertical,
  Pencil,
  Plus,
  Repeat,
  ToggleLeft,
  ToggleRight,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";

type FinanceiroContasRecorrentesProps = {
  tenantSlug: string;
  contas: ContaRecorrenteItem[];
  onSaved: () => void;
};

export function FinanceiroContasRecorrentes({
  tenantSlug,
  contas,
  onSaved,
}: FinanceiroContasRecorrentesProps) {
  const router = useRouter();
  const [modalAberto, setModalAberto] = useState(false);
  const [contaEdicao, setContaEdicao] = useState<ContaRecorrenteItem | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleToggle(contaId: string, ativoAtual: boolean) {
    startTransition(async () => {
      const result = await toggleContaRecorrenteAtivo(
        tenantSlug,
        contaId,
        !ativoAtual,
      );

      if (result.success) {
        toast.success(result.message);
        onSaved();
        router.refresh();
        return;
      }

      toast.error(result.message);
    });
  }

  function handleEditar(conta: ContaRecorrenteItem) {
    setContaEdicao(conta);
    setModalAberto(true);
  }

  function handleNova() {
    setContaEdicao(null);
    setModalAberto(true);
  }

  return (
    <>
      <Panel
        title="Contas recorrentes"
        padded={false}
        action={
          <Button
            type="button"
            variant="secondary"
            size="sm"
            className="gap-1.5"
            onClick={handleNova}
          >
            <Plus className="h-4 w-4" />
            Nova conta recorrente
          </Button>
        }
      >

        {contas.length === 0 ? (
          <EmptyState
            icone={<Repeat />}
            titulo="Nenhuma conta recorrente"
            texto="Aluguel, luz, internet: cadastre uma vez e ela entra todo mês."
          />
        ) : (
          <div className={styles.listaPainel}>
            {contas.map((conta) => (
              <ContaRecorrenteCard
                key={conta.id}
                conta={conta}
                isPending={isPending}
                onEditar={() => handleEditar(conta)}
                onToggle={() => handleToggle(conta.id, conta.ativo)}
              />
            ))}
          </div>
        )}
      </Panel>

      {modalAberto ? (
        <FinanceiroContaRecorrenteModal
          tenantSlug={tenantSlug}
          conta={contaEdicao ?? undefined}
          onClose={() => {
            setModalAberto(false);
            setContaEdicao(null);
          }}
          onSaved={onSaved}
        />
      ) : null}
    </>
  );
}

function ContaRecorrenteCard({
  conta,
  isPending,
  onEditar,
  onToggle,
}: {
  conta: ContaRecorrenteItem;
  isPending: boolean;
  onEditar: () => void;
  onToggle: () => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }

    if (menuOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [menuOpen]);

  return (
    <div className="px-5 py-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-base font-bold text-foreground">{conta.nome}</p>
            <span
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-sm font-medium"
              style={{
                background: "color-mix(in srgb, var(--foreground) 7%, transparent)",
                color: "var(--aco)",
              }}
            >
              <Repeat className="h-3 w-3" />
              Mensal
            </span>
            <span
              className={cn(
                "inline-flex items-center rounded-full px-2.5 py-0.5 text-sm font-medium",
              )}
              style={{
                background: "color-mix(in srgb, var(--foreground) 7%, transparent)",
                color: "var(--aco)",
              }}
            >
              {conta.ativo ? "Ativo" : "Inativo"}
            </span>
          </div>

          <p className="mt-1 text-base text-aco">{conta.categoria}</p>

          <p className="mt-2 text-xl font-bold tabular-nums text-foreground">
            {formatarMoeda(conta.valor)}
          </p>

          <p className="mt-2 inline-flex items-center gap-1.5 text-base text-aco">
            <Calendar className="h-4 w-4" strokeWidth={1.75} />
            Próximo vencimento: dia {conta.diaVencimento}
          </p>
        </div>

        <div ref={menuRef} className="relative shrink-0">
          <button
            type="button"
            disabled={isPending}
            onClick={() => setMenuOpen((open) => !open)}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-aco transition-colors hover:bg-concreto/[0.06] hover:text-foreground disabled:opacity-60"
            aria-label="Ações da conta recorrente"
          >
            <MoreVertical className="h-4 w-4" />
          </button>

          {menuOpen ? (
            <div className="absolute right-0 top-full z-10 mt-1 min-w-[10rem] overflow-hidden rounded-xl border border-border bg-surface py-1 shadow-lg">
              <button
                type="button"
                disabled={isPending}
                onClick={() => {
                  setMenuOpen(false);
                  onEditar();
                }}
                className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-base text-foreground transition-colors hover:bg-concreto/[0.04] disabled:opacity-60"
              >
                <Pencil className="h-4 w-4 text-aco" />
                Editar
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={() => {
                  setMenuOpen(false);
                  onToggle();
                }}
                className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-base text-foreground transition-colors hover:bg-concreto/[0.04] disabled:opacity-60"
              >
                {conta.ativo ? (
                  <ToggleLeft className="h-4 w-4 text-aco" />
                ) : (
                  <ToggleRight className="h-4 w-4 text-aco" />
                )}
                {conta.ativo ? "Desativar" : "Ativar"}
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
