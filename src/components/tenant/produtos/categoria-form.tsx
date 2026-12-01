"use client";

import styles from "@/components/tenant/produtos/produtos.module.css";
import { produtosApiUrl } from "@/lib/produtos-api";
import { cn } from "@/lib/cn";
import { FolderPlus, Trash2, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

type CategoriaFormProps = {
  tenantSlug: string;
  onClose: () => void;
  onSaved: () => void;
};

type CategoriaComUso = {
  id: string;
  nome: string;
  totalProdutos: number;
};

export function CategoriaForm({ tenantSlug, onClose, onSaved }: CategoriaFormProps) {
  const [nome, setNome] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [categorias, setCategorias] = useState<CategoriaComUso[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [excluindoId, setExcluindoId] = useState<string | null>(null);

  const carregarCategorias = useCallback(async () => {
    try {
      const res = await fetch(produtosApiUrl(tenantSlug, "/categorias"));
      const data = await res.json();
      if (res.ok && Array.isArray(data.categorias)) {
        setCategorias(data.categorias);
      }
    } catch {
      /* lista vazia já cobre o caso de falha */
    } finally {
      setCarregando(false);
    }
  }, [tenantSlug]);

  useEffect(() => {
    void carregarCategorias();
  }, [carregarCategorias]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSalvando(true);
    try {
      const res = await fetch(produtosApiUrl(tenantSlug, "/categorias"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nome }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Erro ao criar categoria.");
      toast.success("Categoria criada.");
      setNome("");
      await carregarCategorias();
      onSaved();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao criar categoria.");
    } finally {
      setSalvando(false);
    }
  }

  async function excluirCategoria(categoria: CategoriaComUso) {
    setExcluindoId(categoria.id);
    try {
      const res = await fetch(
        produtosApiUrl(tenantSlug, `/categorias/${categoria.id}`),
        { method: "DELETE" },
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Erro ao excluir categoria.");
      toast.success("Categoria excluída.");
      await carregarCategorias();
      onSaved();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao excluir categoria.");
    } finally {
      setExcluindoId(null);
    }
  }

  return (
    <div className={cn(styles.overlay, "fixed inset-0 z-[60] flex items-center justify-center p-4")}>
      <div className={cn(styles.modal, styles.wrapper, "w-full max-w-md rounded-2xl p-6")}>
        <div className="mb-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-xl"
              style={{
                background: "color-mix(in srgb, var(--primary) 12%, var(--card))",
                color: "var(--primary)",
              }}
            >
              <FolderPlus className="h-5 w-5" />
            </div>
            <h2 className="text-lg font-semibold text-[var(--foreground)]">Categorias</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="rounded-lg p-2 text-[var(--muted-foreground)] transition hover:bg-[color-mix(in_srgb,var(--foreground)_6%,var(--card))] hover:text-[var(--foreground)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="catNome" className="mb-1.5 block text-sm font-medium text-[var(--foreground)]">
              Nome da categoria
            </label>
            <div className="flex gap-2">
              <input
                id="catNome"
                name="nome"
                required
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Ex.: Pomadas"
                className={styles.input}
              />
              <button
                type="submit"
                disabled={salvando}
                className="shrink-0 rounded-xl btn-primary px-5 py-2.5 text-sm font-semibold transition hover:opacity-90 disabled:opacity-50"
              >
                {salvando ? "Salvando…" : "Criar"}
              </button>
            </div>
          </div>
        </form>

        <div className="mt-6">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
            Categorias cadastradas
          </p>
          {carregando ? (
            <p className="text-sm text-[var(--muted-foreground)]">Carregando…</p>
          ) : categorias.length === 0 ? (
            <p className="text-sm text-[var(--muted-foreground)]">
              Nenhuma categoria ainda. Crie a primeira acima.
            </p>
          ) : (
            <ul className="max-h-56 space-y-2 overflow-y-auto pr-1">
              {categorias.map((categoria) => {
                const emUso = categoria.totalProdutos > 0;
                return (
                  <li
                    key={categoria.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[var(--foreground)]">
                        {categoria.nome}
                      </p>
                      <p className="text-xs text-[var(--muted-foreground)]">
                        {emUso
                          ? `${categoria.totalProdutos} produto${categoria.totalProdutos > 1 ? "s" : ""} usando`
                          : "Nenhum produto usando"}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={emUso || excluindoId === categoria.id}
                      onClick={() => excluirCategoria(categoria)}
                      title={
                        emUso
                          ? "Só dá para excluir categorias sem produtos vinculados."
                          : `Excluir ${categoria.nome}`
                      }
                      aria-label={`Excluir categoria ${categoria.nome}`}
                      className="shrink-0 rounded-lg border border-[var(--border)] p-2 text-[var(--produtos-danger)] transition hover:bg-[color-mix(in_srgb,var(--produtos-danger)_10%,var(--card))] disabled:cursor-not-allowed disabled:border-[var(--border)] disabled:text-[var(--muted-foreground)] disabled:opacity-60 disabled:hover:bg-transparent"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[var(--border)] px-5 py-2.5 text-sm font-medium text-[var(--foreground)] transition hover:bg-[color-mix(in_srgb,var(--foreground)_4%,var(--card))]"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
