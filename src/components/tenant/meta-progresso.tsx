"use client";

import { marcarMarcoVisto, registrarSeparacao } from "@/actions/tenant/metas";
import { reaisInteiros } from "@/components/tenant/metas-caixinha";
import { cn } from "@/lib/cn";
import { formatarMoeda } from "@/lib/format";
import type { MetaCaixinhaResumo } from "@/lib/metas-caixinha";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

function lerValor(texto: string): number {
  const n = Number(texto.replace(/[^\d,]/g, "").replace(",", "."));
  return Number.isFinite(n) ? n : 0;
}

/**
 * Progresso da meta: barra fina (Dashboard) ou completa (Metas), a conta
 * traduzida em atendimentos e, na caixinha, "Separe R$ 120 esta semana"
 * com o botão "Separei". O Vellum IA não guarda dinheiro: só registra.
 */
export function MetaProgresso({
  tenantSlug,
  meta,
  compacto = false,
  metasHref,
}: {
  tenantSlug: string;
  meta: MetaCaixinhaResumo;
  compacto?: boolean;
  metasHref?: string;
}) {
  const router = useRouter();
  const [pendente, start] = useTransition();
  const [separar, setSeparar] = useState(() =>
    meta.semana && meta.semana.sugerido > 0 ? String(meta.semana.sugerido).replace(".", ",") : "",
  );
  const [marcoFechado, setMarcoFechado] = useState(false);
  const clientes = meta.medida === "clientes";
  const fmt = (v: number) => (clientes ? `${Math.round(v)}` : reaisInteiros(v));

  function registrar() {
    const valor = lerValor(separar);
    start(async () => {
      const r = await registrarSeparacao(tenantSlug, meta.id, valor);
      if (!r.success) return void toast.error(r.message);
      toast.success(`Anotado: ${formatarMoeda(valor)} separados pra ${meta.nome}.`);
      router.refresh();
    });
  }

  function fecharMarco() {
    if (!meta.marcoPendente) return;
    setMarcoFechado(true);
    void marcarMarcoVisto(tenantSlug, meta.id, meta.marcoPendente);
  }

  const marco = meta.marcoPendente && !marcoFechado ? meta.marcoPendente : null;

  return (
    <section
      aria-label={`Meta: ${meta.nome}`}
      data-meta-progresso
      className={cn("rounded-2xl border border-border bg-surface", compacto ? "p-4" : "p-5")}
    >
      {marco ? (
        <div role="status" className="mb-3 flex items-center justify-between gap-3 rounded-xl bg-accent/10 px-3 py-2 text-sm text-foreground">
          <span>
            🎯 Você chegou a <strong>{marco}%</strong> de {meta.nome}!
          </span>
          <button type="button" onClick={fecharMarco} className="shrink-0 font-semibold text-accent">
            Boa!
          </button>
        </div>
      ) : null}

      <div className="flex items-baseline justify-between gap-3">
        <p className="min-w-0 truncate font-semibold text-foreground">
          {metasHref ? (
            <Link href={metasHref} className="hover:underline">
              {meta.nome}
            </Link>
          ) : (
            meta.nome
          )}
        </p>
        <span className="shrink-0 text-sm font-bold tabular-nums text-foreground">{Math.floor(meta.percentual)}%</span>
      </div>
      <div className={cn("mt-2 overflow-hidden rounded-full bg-concreto/10", compacto ? "h-1.5" : "h-3")} aria-hidden>
        <div className="h-full rounded-full bg-accent" style={{ width: `${Math.max(2, meta.percentual)}%` }} />
      </div>
      <p className="mt-1.5 text-sm tabular-nums text-aco">
        {meta.tipo === "CAIXINHA" && meta.regras.length > 0 ? "Separado: " : meta.tipo === "FATURAMENTO" ? "Faturado no mês: " : ""}
        <strong className="text-foreground">{fmt(Math.min(meta.acumulado, meta.valorTotal))}</strong> de {fmt(meta.valorTotal)}
        {clientes ? " clientes" : ""}
      </p>
      {meta.traducao ? <p className="mt-1 text-sm text-foreground">{meta.traducao.charAt(0).toUpperCase() + meta.traducao.slice(1)}.</p> : null}

      {meta.semana ? (
        meta.semana.sugerido > 0 ? (
          <div className="mt-3 rounded-xl border border-concreto/10 p-3" data-separar>
            <p className="text-sm font-semibold text-foreground">
              Separe {formatarMoeda(meta.semana.sugerido)} esta semana
            </p>
            {!compacto ? (
              <ul className="mt-1 text-xs text-aco">
                {meta.semana.partes.map((p) => (
                  <li key={p.rotulo}>
                    {p.rotulo}: {formatarMoeda(p.valor)}
                  </li>
                ))}
              </ul>
            ) : null}
            <div className="mt-2 flex items-center gap-2">
              <input
                inputMode="decimal"
                aria-label="Quanto você separou"
                value={separar}
                onChange={(e) => setSeparar(e.target.value)}
                className="w-28 rounded-lg border border-concreto/15 bg-surface px-2 py-1.5 text-right tabular-nums"
              />
              <button
                type="button"
                disabled={pendente || lerValor(separar) <= 0}
                onClick={registrar}
                className="plataforma-btn-coral h-9 px-4 text-sm"
              >
                Separei
              </button>
            </div>
          </div>
        ) : meta.semana.separado > 0 ? (
          <p className="mt-2 text-sm text-foreground">
            ✓ Esta semana você separou {formatarMoeda(meta.semana.separado)}.
          </p>
        ) : (
          <p className="mt-2 text-sm text-aco">Nada pra separar ainda esta semana: entra conforme as regras rendem.</p>
        )
      ) : null}

      {!compacto && meta.tipo === "CAIXINHA" && meta.regras.length === 0 ? (
        <p className="mt-2 text-[13px] text-aco">
          Meta antiga: mostra a receita registrada desde que ela começou. Edite e diga de onde sai o dinheiro pra ter a sugestão de quanto separar.
        </p>
      ) : null}
    </section>
  );
}
