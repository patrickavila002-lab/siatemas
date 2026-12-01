"use client";

import { reaisInteiros } from "@/components/tenant/metas-caixinha";
import { cn } from "@/lib/cn";
import { useState } from "react";

const DIAS = ["S", "T", "Q", "Q", "S", "S", "D"];
const DIAS_NOME = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];

/**
 * Mini gráfico da receita da semana (seg → dom). Coral = dia com receita;
 * dia sem receita ou futuro fica listrado ("aguardando"); hoje sem receita
 * fica só com contorno pontilhado ("o dia tá aberto, registre").
 * Passar o mouse (ou tocar) mostra o valor.
 */
export function PainelSemanaBarras({
  valores,
  hojeIndice,
}: {
  valores: number[];
  hojeIndice: number;
}) {
  const [clicado, setClicado] = useState<number | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const ativo = hover ?? clicado;
  const max = Math.max(...valores, 0);

  return (
    <div className="mt-5" aria-label="Receita da semana">
      <div className="relative flex h-24 items-end gap-2">
        {valores.map((valor, i) => {
          const hoje = i === hojeIndice;
          const comReceita = valor > 0 && i <= hojeIndice;
          const altura = comReceita && max > 0 ? Math.max((valor / max) * 100, 10) : hoje ? 30 : 16;
          return (
            <button
              key={i}
              type="button"
              onClick={() => setClicado(clicado === i ? null : i)}
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
              onBlur={() => setClicado((a) => (a === i ? null : a))}
              aria-label={`${DIAS_NOME[i]}: ${reaisInteiros(valor)}`}
              className="relative flex h-full flex-1 items-end focus-visible:outline-none"
            >
              {ativo === i ? (
                <span
                  role="tooltip"
                  className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-[#1a1a1a] px-3 py-1.5 text-xs font-semibold tabular-nums text-white shadow-[0_6px_18px_rgba(0,0,0,0.28)] ring-1 ring-white/10"
                >
                  {DIAS_NOME[i]}: {reaisInteiros(valor)}
                  <span
                    className="absolute left-1/2 top-full -translate-x-1/2 border-[5px] border-transparent border-t-[#1a1a1a]"
                    aria-hidden
                  />
                </span>
              ) : null}
              <span
                className={cn(
                  "block w-full rounded-t-lg rounded-b-sm transition-[height,opacity] duration-300",
                  comReceita
                    ? "bg-[color-mix(in_srgb,var(--foreground)_70%,transparent)]"
                    : hoje
                      ? "plataforma-barra-hoje-vazia"
                      : "plataforma-barra-vazia",
                  comReceita && !hoje && "opacity-75",
                  ativo === i && comReceita && "opacity-100",
                  hoje && comReceita && "bg-foreground",
                )}
                style={{ height: `${altura}%` }}
              />
            </button>
          );
        })}
      </div>
      <div className="mt-1.5 flex gap-2">
        {DIAS.map((d, i) => (
          <span
            key={i}
            className={cn(
              "flex-1 text-center text-xs",
              i === hojeIndice ? "font-bold text-foreground" : "text-aco",
            )}
          >
            {d}
          </span>
        ))}
      </div>
    </div>
  );
}
