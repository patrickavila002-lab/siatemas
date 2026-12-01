"use client";

import type { AgendamentoDiaItem, ProdutoItem } from "@/components/tenant/produtos/types";
import styles from "@/components/tenant/produtos/produtos.module.css";
import { formatarMoeda } from "@/lib/format";
import { produtosApiUrl } from "@/lib/produtos-api";
import { cn } from "@/lib/cn";
import {
  Minus,
  Package,
  Plus,
  Search,
  ShoppingCart,
  User,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

type VendaFormProps = {
  tenantSlug: string;
  produtos: ProdutoItem[];
  agendamento?: AgendamentoDiaItem | null;
  produtoInicial?: ProdutoItem | null;
  onClose: () => void;
  onSaved: () => void;
};

export function VendaForm({
  tenantSlug,
  produtos,
  agendamento,
  produtoInicial,
  onClose,
  onSaved,
}: VendaFormProps) {
  const [busca, setBusca] = useState("");
  const [produtoId, setProdutoId] = useState(produtoInicial?.id ?? "");
  const [variacaoId, setVariacaoId] = useState("");
  const [quantidade, setQuantidade] = useState(1);
  const [precoUnitario, setPrecoUnitario] = useState(
    produtoInicial ? produtoInicial.precoAtual : 0,
  );
  const [clienteNome, setClienteNome] = useState(agendamento?.clienteNome ?? "");
  const [salvando, setSalvando] = useState(false);

  const produto = produtos.find((p) => p.id === produtoId);
  const variacoes = produto?.variacoes ?? [];
  const total = quantidade * (Number(precoUnitario) || 0);

  const produtosFiltrados = useMemo(() => {
    const q = busca.trim().toLowerCase();
    if (!q) return produtos.filter((p) => p.ativo && p.estoque > 0);
    return produtos.filter(
      (p) => p.ativo && p.estoque > 0 && p.nome.toLowerCase().includes(q),
    );
  }, [produtos, busca]);

  function selecionarProduto(p: ProdutoItem) {
    setProdutoId(p.id);
    setVariacaoId("");
    setPrecoUnitario(p.precoAtual);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!produtoId) {
      toast.error("Selecione um produto.");
      return;
    }
    setSalvando(true);
    try {
      const res = await fetch(produtosApiUrl(tenantSlug, "/vendas"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          produtoId,
          variacaoId: variacaoId || null,
          agendamentoId: agendamento?.id ?? null,
          clienteId: agendamento?.clienteId ?? null,
          clienteNome: clienteNome || null,
          quantidade,
          precoUnitario: Number(precoUnitario),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Erro ao registrar venda.");
      toast.success("Venda registrada.");
      onSaved();
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao registrar venda.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div className={cn(styles.overlay, "fixed inset-0 z-50 flex items-center justify-center p-4")}>
      <div
        className={cn(
          styles.modal,
          "flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl",
        )}
      >
        <div className="flex items-center gap-3 border-b border-[var(--border)] px-6 py-4">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-xl"
            style={{
              background: "color-mix(in srgb, var(--primary) 12%, var(--card))",
              color: "var(--primary)",
            }}
          >
            <ShoppingCart className="h-5 w-5" />
          </div>
          <h2 className="flex-1 text-lg font-semibold text-[var(--foreground)]">
            {agendamento ? "Adicionar produtos ao atendimento" : "Registrar venda avulsa"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-[var(--muted-foreground)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {agendamento ? (
          <div className="mx-6 mt-4 rounded-xl border border-[var(--border)] bg-[color-mix(in_srgb,var(--primary)_6%,var(--card))] px-4 py-3 text-sm text-[var(--foreground)]">
            {agendamento.horario} — {agendamento.clienteNome} · {agendamento.servicoNome}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted-foreground)]" />
              <input
                type="search"
                placeholder="Buscar produto..."
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                className={cn(styles.input, styles.inputWithIcon)}
              />
            </div>

            <div className="max-h-48 space-y-2 overflow-y-auto rounded-xl border border-[var(--border)] p-2">
              {produtosFiltrados.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => selecionarProduto(p)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition",
                    produtoId === p.id
                      ? "bg-[color-mix(in_srgb,var(--primary)_12%,var(--card))] ring-1 ring-[color-mix(in_srgb,var(--primary)_30%,var(--border))]"
                      : "hover:bg-[color-mix(in_srgb,var(--foreground)_4%,var(--card))]",
                  )}
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[color-mix(in_srgb,var(--muted-foreground)_12%,var(--card))]">
                    {p.foto ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.foto} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <Package className="h-5 w-5 text-[var(--muted-foreground)]" />
                    )}
                  </div>
                  <span className="flex-1 text-sm font-medium text-[var(--foreground)]">
                    {p.nome}
                  </span>
                  <span className="text-sm font-semibold text-[var(--primary)]">
                    {formatarMoeda(p.precoAtual)}
                  </span>
                </button>
              ))}
            </div>

            {variacoes.length > 0 ? (
              <div>
                <label className="mb-1.5 block text-sm font-medium text-[var(--foreground)]">
                  Variação
                </label>
                <select
                  value={variacaoId}
                  onChange={(e) => {
                    setVariacaoId(e.target.value);
                    const v = variacoes.find((x) => x.id === e.target.value);
                    if (v?.precoVenda != null) setPrecoUnitario(v.precoVenda);
                  }}
                  className={styles.input}
                >
                  <option value="">Padrão</option>
                  {variacoes.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.nome} ({v.estoque} un.)
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            <div>
              <label className="mb-2 block text-sm font-medium text-[var(--foreground)]">
                Quantidade
              </label>
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => setQuantidade((q) => Math.max(1, q - 1))}
                  className="flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--border)] text-[var(--foreground)] hover:bg-[color-mix(in_srgb,var(--foreground)_4%,var(--card))]"
                >
                  <Minus className="h-5 w-5" />
                </button>
                <span className="min-w-[3rem] text-center text-2xl font-bold text-[var(--foreground)]">
                  {quantidade}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantidade((q) => q + 1)}
                  className="flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--border)] text-[var(--foreground)] hover:bg-[color-mix(in_srgb,var(--foreground)_4%,var(--card))]"
                >
                  <Plus className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="precoUnitario" className="mb-1.5 block text-sm font-medium text-[var(--foreground)]">
                Preço unitário
              </label>
              <input
                id="precoUnitario"
                type="number"
                step="0.01"
                min="0"
                value={precoUnitario}
                onChange={(e) => setPrecoUnitario(Number(e.target.value))}
                className={styles.input}
              />
            </div>

            {!agendamento ? (
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted-foreground)]" />
                <input
                  type="text"
                  placeholder="Nome do cliente (opcional)"
                  value={clienteNome}
                  onChange={(e) => setClienteNome(e.target.value)}
                  className={cn(styles.input, styles.inputWithIcon)}
                />
              </div>
            ) : null}

            <div
              className="rounded-2xl border border-[var(--border)] p-4 text-center"
              style={{
                background: "color-mix(in srgb, var(--primary) 8%, var(--card))",
              }}
            >
              <p className="text-xs font-medium uppercase tracking-wider text-[var(--muted-foreground)]">
                Total
              </p>
              <p className="mt-1 text-3xl font-bold text-[var(--foreground)]">
                {formatarMoeda(total)}
              </p>
            </div>
          </div>

          <div className="flex justify-end gap-3 border-t border-[var(--border)] px-6 py-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[var(--border)] px-5 py-2.5 text-sm font-medium text-[var(--foreground)]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={salvando}
              className="rounded-xl btn-primary px-5 py-2.5 text-sm font-semibold disabled:opacity-50"
            >
              {salvando ? "Registrando…" : "Registrar venda"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
