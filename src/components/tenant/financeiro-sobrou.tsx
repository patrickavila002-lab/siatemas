"use client";

import { ContasFixasFolha } from "@/components/tenant/contas-fixas-editor";
import { formatarMoeda } from "@/lib/format";
import { useRouter } from "next/navigation";
import { useState } from "react";

/**
 * O número principal do Financeiro: "Sobrou no mês" = receita − comissões −
 * contas fixas − despesas. Sem conta fixa cadastrada, o próprio número leva
 * o dono até o cadastro.
 */
export function FinanceiroSobrou({
  tenantSlug,
  rotuloPeriodo,
  mesAtual,
  receita,
  comissoes,
  despesas,
  contasFixasAtivas,
  onAtualizar,
}: {
  tenantSlug: string;
  rotuloPeriodo: string;
  mesAtual: boolean;
  receita: number;
  comissoes: number;
  /** Todas as despesas do período (contas fixas e comissões incluídas). */
  despesas: number;
  contasFixasAtivas: number;
  onAtualizar?: () => void;
}) {
  const router = useRouter();
  const [aberto, setAberto] = useState(false);
  const sobrou = receita - despesas;
  const outras = Math.max(0, despesas - comissoes);
  return (
    <section className="rounded-2xl border border-border bg-surface p-5" data-sobrou>
      <p className="text-sm font-semibold uppercase tracking-wide text-aco">
        {mesAtual ? "Sobrou no mês" : `Sobrou · ${rotuloPeriodo}`}
      </p>
      <p
        className={`mt-1 text-4xl font-bold tabular-nums ${sobrou >= 0 ? "text-foreground" : "plataforma-texto-perigo"}`}
      >
        {formatarMoeda(sobrou)}
      </p>
      <p className="mt-2 text-sm text-aco">
        {formatarMoeda(receita)} de receita − {formatarMoeda(comissoes)} de comissões −{" "}
        {formatarMoeda(outras)} de contas e despesas
      </p>
      {contasFixasAtivas === 0 ? (
        <div className="mt-3 flex flex-col gap-2 rounded-xl bg-amber-500/10 px-3 py-2.5 text-sm text-foreground sm:flex-row sm:items-center sm:justify-between">
          <span>Esse valor ainda não desconta aluguel, água e luz.</span>
          <button type="button" onClick={() => setAberto(true)} className="plataforma-btn-coral h-9 shrink-0 px-3 text-sm">
            Cadastrar contas fixas
          </button>
        </div>
      ) : null}
      {aberto ? (
        <ContasFixasFolha
          tenantSlug={tenantSlug}
          onClose={() => {
            setAberto(false);
            if (onAtualizar) onAtualizar();
            else router.refresh();
          }}
        />
      ) : null}
    </section>
  );
}
