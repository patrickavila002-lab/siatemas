import { cn } from "@/lib/cn";
import Link from "next/link";
import type { ReactNode } from "react";

export type KpiItem = {
  rotulo: string;
  valor: ReactNode;
  /** Linha de apoio (12px). */
  apoio?: ReactNode;
  icone?: ReactNode;
  /** O número leva pra tela de detalhe. */
  href?: string;
};

/**
 * Grupo de números: UM painel com os números lado a lado e divisória
 * vertical de 1px (no celular, 2 por linha). Nada de um card por número.
 */
export function KpiFaixa({ itens, className }: { itens: KpiItem[]; className?: string }) {
  return (
    <section
      className={cn("kpi-faixa rounded-xl border border-border bg-surface", className)}
      style={{ "--kpi-cols": itens.length } as React.CSSProperties}
    >
      {itens.map((item) => {
        const corpo = (
          <>
          <p className="flex items-start justify-between gap-2 text-xs font-medium uppercase tracking-wide text-aco">
            <span className="line-clamp-2">{item.rotulo}</span>
            {item.icone ? (
              <span className="shrink-0 text-aco [&_svg]:size-[18px]" aria-hidden>
                {item.icone}
              </span>
            ) : null}
          </p>
          <p className="mt-1.5 truncate text-2xl font-bold leading-tight tabular-nums text-foreground">
            {item.valor}
          </p>
          {item.apoio ? <p className="mt-1 text-xs text-aco">{item.apoio}</p> : null}
          </>
        );
        return item.href ? (
          <Link
            key={item.rotulo}
            href={item.href}
            className="kpi-faixa__item block min-w-0 px-5 py-4 transition-colors duration-150 hover:bg-[color-mix(in_srgb,var(--foreground)_3%,transparent)]"
          >
            {corpo}
          </Link>
        ) : (
          <div key={item.rotulo} className="kpi-faixa__item min-w-0 px-5 py-4">
            {corpo}
          </div>
        );
      })}
    </section>
  );
}
