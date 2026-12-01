"use client";

import { buscarClientes } from "@/actions/tenant/agenda";
import type { PlanoItem } from "@/components/tenant/planos/types";
import styles from "@/components/tenant/planos/planos.module.css";
import { planosApiUrl } from "@/lib/planos-api";
import { cn } from "@/lib/cn";
import { formatarMoeda } from "@/lib/format";
import { Search, User, X } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

type ClienteBusca = { id: string; nome: string; telefone: string };

type AssinaturaFormProps = {
  tenantSlug: string;
  planos: PlanoItem[];
  planoPreSelecionado?: string;
  onClose: () => void;
  onSaved: () => void;
};

export function AssinaturaForm({
  tenantSlug,
  planos,
  planoPreSelecionado,
  onClose,
  onSaved,
}: AssinaturaFormProps) {
  const [salvando, setSalvando] = useState(false);
  const [busca, setBusca] = useState("");
  const [clientes, setClientes] = useState<ClienteBusca[]>([]);
  const [clienteSelecionado, setClienteSelecionado] = useState<ClienteBusca | null>(null);
  const [planoId, setPlanoId] = useState(planoPreSelecionado ?? "");
  const [observacao, setObservacao] = useState("");

  const planosAtivos = planos.filter((p) => p.ativo);
  const planoSel = planosAtivos.find((p) => p.id === planoId);

  useEffect(() => {
    if (busca.trim().length < 2) {
      setClientes([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const result = await buscarClientes(tenantSlug, busca);
        setClientes(result);
      } catch {
        setClientes([]);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [busca, tenantSlug]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!clienteSelecionado) {
      toast.error("Selecione um cliente.");
      return;
    }
    if (!planoId) {
      toast.error("Selecione um plano.");
      return;
    }

    setSalvando(true);
    try {
      const res = await fetch(planosApiUrl(tenantSlug, "/assinaturas"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planoId,
          clienteId: clienteSelecionado.id,
          observacao: observacao.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Erro ao vincular.");
      toast.success("Cliente vinculado e plano ativado.");
      onSaved();
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao vincular.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div className={cn(styles.overlay, "fixed inset-0 z-50 flex items-center justify-center p-4")}>
      <div className={cn(styles.modal, "w-full max-w-md rounded-2xl p-6")}>
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-lg font-bold text-[var(--foreground)]">Vincular cliente</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[var(--muted-foreground)] hover:bg-[color-mix(in_srgb,var(--foreground)_5%,var(--card))]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium">Buscar cliente</label>
            {clienteSelecionado ? (
              <div className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[color-mix(in_srgb,var(--primary)_8%,var(--card))] px-3 py-2">
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-[var(--primary)]" />
                  <div>
                    <p className="text-sm font-medium">{clienteSelecionado.nome}</p>
                    <p className="text-xs text-[var(--muted-foreground)]">
                      {clienteSelecionado.telefone}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setClienteSelecionado(null)}
                  className="text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted-foreground)]" />
                  <input
                    className={cn(styles.input, styles.inputWithIcon)}
                    value={busca}
                    onChange={(e) => setBusca(e.target.value)}
                    placeholder="Nome ou telefone..."
                  />
                </div>
                {clientes.length > 0 ? (
                  <ul className="mt-2 max-h-40 overflow-y-auto rounded-xl border border-[var(--border)]">
                    {clientes.map((c) => (
                      <li key={c.id}>
                        <button
                          type="button"
                          onClick={() => {
                            setClienteSelecionado(c);
                            setBusca("");
                            setClientes([]);
                          }}
                          className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm hover:bg-[color-mix(in_srgb,var(--foreground)_4%,var(--card))]"
                        >
                          <User className="h-4 w-4 text-[var(--muted-foreground)]" />
                          <span className="font-medium">{c.nome}</span>
                          <span className="text-[var(--muted-foreground)]">{c.telefone}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium">Plano</label>
            <select
              className={styles.input}
              value={planoId}
              onChange={(e) => setPlanoId(e.target.value)}
              required
            >
              <option value="">Selecione um plano</option>
              {planosAtivos.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nome} — {formatarMoeda(p.preco)} — {p.duracaoDias} dias
                </option>
              ))}
            </select>
          </div>

          {clienteSelecionado && planoSel ? (
            <div className="rounded-xl border border-[var(--border)] bg-[color-mix(in_srgb,var(--foreground)_3%,var(--card))] p-4 text-sm text-[var(--foreground)]">
              <strong>{clienteSelecionado.nome}</strong> será vinculado ao plano{" "}
              <strong>{planoSel.nome}</strong> por <strong>{planoSel.duracaoDias} dias</strong> a
              partir de hoje.
            </div>
          ) : null}

          <div>
            <label className="mb-1.5 block text-sm font-medium">Observação (opcional)</label>
            <textarea
              className={cn(styles.input, "min-h-[60px] resize-y")}
              value={observacao}
              onChange={(e) => setObservacao(e.target.value)}
              placeholder="Notas internas..."
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-[var(--border)] px-4 py-2.5 text-sm font-medium"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={salvando}
              className="flex-1 rounded-xl btn-primary px-4 py-2.5 text-sm font-semibold disabled:opacity-60"
            >
              {salvando ? "Vinculando..." : "Vincular e ativar"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
