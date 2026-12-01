"use client";

import type { ProdutoItem } from "@/components/tenant/produtos/types";
import styles from "@/components/tenant/produtos/produtos.module.css";
import { produtosApiUrl } from "@/lib/produtos-api";
import { cn } from "@/lib/cn";
import { PackagePlus, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

type EstoqueModalProps = {
  tenantSlug: string;
  produto: ProdutoItem;
  onClose: () => void;
  onSaved: () => void;
};

export function EstoqueModal({
  tenantSlug,
  produto,
  onClose,
  onSaved,
}: EstoqueModalProps) {
  const [tipo, setTipo] = useState<"ENTRADA" | "AJUSTE">("ENTRADA");
  const [quantidade, setQuantidade] = useState(
    tipo === "AJUSTE" ? String(produto.estoque) : "1",
  );
  const [motivo, setMotivo] = useState("");
  const [salvando, setSalvando] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!motivo.trim()) {
      toast.error("Informe o motivo.");
      return;
    }
    setSalvando(true);
    try {
      const res = await fetch(produtosApiUrl(tenantSlug, "/estoque"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          produtoId: produto.id,
          tipo,
          quantidade: Number(quantidade),
          motivo: motivo.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Erro na movimentação.");
      toast.success("Estoque atualizado.");
      onSaved();
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro na movimentação.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div className={cn(styles.overlay, "fixed inset-0 z-50 flex items-center justify-center p-4")}>
      <div className={cn(styles.modal, "w-full max-w-md rounded-2xl p-6")}>
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-xl"
              style={{
                background: "color-mix(in srgb, var(--primary) 12%, var(--card))",
                color: "var(--primary)",
              }}
            >
              <PackagePlus className="h-5 w-5" />
            </div>
            <h2 className="text-lg font-semibold text-[var(--foreground)]">
              Ajustar estoque
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-[var(--muted-foreground)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mb-6 rounded-xl border border-[var(--border)] bg-[color-mix(in_srgb,var(--foreground)_3%,var(--card))] px-4 py-3 text-sm text-[var(--muted-foreground)]">
          <span className="font-semibold text-[var(--foreground)]">{produto.nome}</span>
          {" — "}estoque atual:{" "}
          <strong className="text-[var(--foreground)]">{produto.estoque}</strong>
        </p>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="mb-2 block text-sm font-medium text-[var(--foreground)]">
              Tipo
            </label>
            <div className="flex gap-2">
              {(["ENTRADA", "AJUSTE"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    setTipo(t);
                    if (t === "AJUSTE") setQuantidade(String(produto.estoque));
                    else setQuantidade("1");
                  }}
                  className={cn(
                    "flex-1 rounded-xl border px-4 py-2.5 text-sm font-medium transition",
                    tipo === t
                      ? "border-[color-mix(in_srgb,var(--primary)_40%,var(--border))] bg-[color-mix(in_srgb,var(--primary)_12%,var(--card))] text-[var(--foreground)]"
                      : "border-[var(--border)] text-[var(--muted-foreground)] hover:bg-[color-mix(in_srgb,var(--foreground)_4%,var(--card))]",
                  )}
                >
                  {t === "ENTRADA" ? "Entrada" : "Ajuste"}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="quantidade" className="mb-1.5 block text-sm font-medium text-[var(--foreground)]">
              {tipo === "AJUSTE" ? "Novo estoque" : "Quantidade"}
            </label>
            <input
              id="quantidade"
              type="number"
              min="0"
              value={quantidade}
              onChange={(e) => setQuantidade(e.target.value)}
              className={styles.input}
            />
          </div>

          <div>
            <label htmlFor="motivo" className="mb-1.5 block text-sm font-medium text-[var(--foreground)]">
              Motivo
            </label>
            <textarea
              id="motivo"
              required
              rows={3}
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              className={styles.input}
              placeholder="Descreva o motivo da movimentação..."
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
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
              {salvando ? "Salvando…" : "Confirmar"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
