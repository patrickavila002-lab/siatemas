"use client";

import { cn } from "@/lib/cn";
import { formatarMoeda } from "@/lib/format";
import { useEffect, useRef, useState } from "react";
import { CartesianGrid, Line, LineChart, Tooltip, XAxis, YAxis } from "recharts";

type Ponto = {
  label: string;
  total: number;
  solucoes: number;
  ferramentas: number;
  servicos: number;
};

type ChaveSerie = "total" | "solucoes" | "ferramentas" | "servicos";

const SERIES: { chave: ChaveSerie; label: string; cor: string }[] = [
  { chave: "total", label: "Total", cor: "var(--viz-total)" },
  { chave: "solucoes", label: "Soluções", cor: "var(--viz-solucoes)" },
  { chave: "ferramentas", label: "Ferramentas", cor: "var(--viz-ferramentas)" },
  { chave: "servicos", label: "Serviços", cor: "var(--viz-servicos)" },
];

const LABEL_SERIE = Object.fromEntries(SERIES.map((s) => [s.chave, s.label]));

const ALTURA = 260;

const moedaCompacta = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  notation: "compact",
  maximumFractionDigits: 1,
});

/**
 * Receita no período — linha Total + uma por fonte, cada uma com toggle.
 * Mesma estratégia do mini chart de afiliados: mede o container antes de
 * montar o Recharts (evita width -1 no primeiro paint).
 */
export function AdminReceitaChart({ serie }: { serie: Ponto[] }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [largura, setLargura] = useState(0);
  const [visiveis, setVisiveis] = useState<Record<ChaveSerie, boolean>>({
    total: true,
    solucoes: true,
    ferramentas: true,
    servicos: true,
  });

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const medir = () => {
      const w = Math.floor(el.getBoundingClientRect().width);
      if (w > 1) setLargura((prev) => (prev === w ? prev : w));
    };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  function alternar(chave: ChaveSerie) {
    setVisiveis((prev) => {
      const ativas = Object.values(prev).filter(Boolean).length;
      if (prev[chave] && ativas === 1) return prev;
      return { ...prev, [chave]: !prev[chave] };
    });
  }

  const semDados = serie.every((p) => p.total === 0);

  return (
    <div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Linhas do gráfico">
        {SERIES.map((s) => {
          const ativa = visiveis[s.chave];
          return (
            <button
              key={s.chave}
              type="button"
              aria-pressed={ativa}
              onClick={() => alternar(s.chave)}
              className={cn(
                "inline-flex items-center gap-2 rounded-full border border-border px-3 py-1 text-xs font-medium transition",
                ativa
                  ? "bg-surface text-foreground hover:bg-background"
                  : "bg-transparent text-muted opacity-60 hover:opacity-100",
              )}
            >
              <span
                aria-hidden
                className="h-[3px] w-4 rounded-full"
                style={{ background: s.cor, opacity: ativa ? 1 : 0.35 }}
              />
              {s.label}
            </button>
          );
        })}
      </div>

      <div ref={wrapRef} className="mt-4 w-full" style={{ height: ALTURA }}>
        {semDados ? (
          <div className="flex h-full items-center justify-center rounded-xl bg-foreground/[0.03] text-sm text-muted">
            Sem receita registrada neste período
          </div>
        ) : largura > 1 ? (
          <LineChart
            width={largura}
            height={ALTURA}
            data={serie}
            margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
            accessibilityLayer
          >
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 11, fill: "var(--muted)" }}
              minTickGap={20}
              interval="preserveStartEnd"
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              width={68}
              tick={{ fontSize: 11, fill: "var(--muted)" }}
              tickFormatter={(v: number) => moedaCompacta.format(v)}
            />
            <Tooltip
              cursor={{ stroke: "var(--muted)", strokeWidth: 1, strokeOpacity: 0.5 }}
              content={({ active, payload, label }) => {
                if (!active || !payload?.length) return null;
                return (
                  <div className="min-w-44 rounded-xl border border-border bg-surface px-3 py-2 text-xs shadow-lg">
                    <p className="mb-1.5 font-semibold text-foreground">{String(label)}</p>
                    {payload.map((p) => (
                      <div
                        key={String(p.dataKey)}
                        className="flex items-center justify-between gap-4 py-0.5"
                      >
                        <span className="flex items-center gap-1.5 text-muted">
                          <span
                            aria-hidden
                            className="h-[3px] w-3 rounded-full"
                            style={{ background: p.color }}
                          />
                          {LABEL_SERIE[String(p.dataKey)] ?? p.name}
                        </span>
                        <span className="font-medium tabular-nums text-foreground">
                          {formatarMoeda(Number(p.value ?? 0))}
                        </span>
                      </div>
                    ))}
                  </div>
                );
              }}
            />
            {SERIES.filter((s) => visiveis[s.chave]).map((s) => (
              <Line
                key={s.chave}
                type="monotone"
                dataKey={s.chave}
                name={s.label}
                stroke={s.cor}
                strokeWidth={s.chave === "total" ? 2.5 : 2}
                dot={false}
                activeDot={{ r: 4, strokeWidth: 2, stroke: "var(--surface)" }}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        ) : null}
      </div>
    </div>
  );
}
