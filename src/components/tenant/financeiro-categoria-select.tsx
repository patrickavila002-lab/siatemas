"use client";

import { CATEGORIAS_DESPESA_GRUPOS } from "@/lib/financeiro-categorias";
import { cn } from "@/lib/cn";
import { useMemo, useState } from "react";

type FinanceiroCategoriaSelectProps = {
  id: string;
  name: string;
  label: string;
  defaultValue?: string;
  error?: string;
  required?: boolean;
};

export function FinanceiroCategoriaSelect({
  id,
  name,
  label,
  defaultValue,
  error,
  required = true,
}: FinanceiroCategoriaSelectProps) {
  const [busca, setBusca] = useState("");
  const [selecionada, setSelecionada] = useState(defaultValue ?? "");

  const gruposFiltrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    if (!termo) return CATEGORIAS_DESPESA_GRUPOS;

    return CATEGORIAS_DESPESA_GRUPOS.map((grupo) => ({
      ...grupo,
      categorias: grupo.categorias.filter(
        (cat) =>
          cat.toLowerCase().includes(termo) ||
          grupo.grupo.toLowerCase().includes(termo),
      ),
    })).filter((grupo) => grupo.categorias.length > 0);
  }, [busca]);

  return (
    <div className="space-y-2">
      <label
        htmlFor={id}
        className="block text-sm font-medium tracking-wide text-concreto"
      >
        {label}
      </label>

      <input
        type="search"
        placeholder="Buscar categoria..."
        value={busca}
        onChange={(e) => setBusca(e.target.value)}
        className="w-full rounded-xl border border-concreto/12 bg-surface px-4 py-2.5 text-sm text-foreground outline-none focus:border-luz-servico/50 focus:ring-2 focus:ring-luz-servico/10"
      />

      <input type="hidden" name={name} value={selecionada} />

      <div
        className={cn(
          "max-h-48 overflow-y-auto rounded-xl border border-concreto/12 bg-surface",
          error && "border-error/40",
        )}
      >
        {gruposFiltrados.length === 0 ? (
          <p className="px-4 py-3 text-sm text-aco">Nenhuma categoria encontrada.</p>
        ) : (
          gruposFiltrados.map((grupo) => (
            <div key={grupo.grupo}>
              <p className="sticky top-0 bg-surface/95 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-aco backdrop-blur-sm">
                {grupo.grupo}
              </p>
              {grupo.categorias.map((categoria) => (
                <button
                  key={categoria}
                  type="button"
                  onClick={() => setSelecionada(categoria)}
                  className={cn(
                    "w-full px-4 py-2 text-left text-sm transition-colors hover:bg-concreto/5",
                    selecionada === categoria
                      ? "bg-luz-servico/10 font-medium text-foreground"
                      : "text-foreground",
                  )}
                >
                  {categoria}
                </button>
              ))}
            </div>
          ))
        )}
      </div>

      {selecionada ? (
        <p className="text-xs text-aco">
          Selecionada: <span className="font-medium text-foreground">{selecionada}</span>
        </p>
      ) : required ? (
        <p className="text-xs text-aco">Selecione uma categoria na lista acima.</p>
      ) : null}

      {error ? (
        <p id={`${id}-error`} className="text-xs text-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}
