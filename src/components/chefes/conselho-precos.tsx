"use client";

/**
 * Conselho na lista de Serviços: quanto cada hora atendida custa em contas
 * fixas e, em cada serviço, um medidor do preço contra o custo do tempo dele.
 * Serviço que não paga o próprio tempo ganha "ajustar para R$ X" (um toque,
 * mesma ação do preço na linha).
 */
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";

import { atualizarPrecoServico } from "@/actions/tenant/servicos";
import { FaltaChefe, MarcaExemplo, SeloChefe, useChefes } from "@/components/chefes/chefe-ui";
import type { LeituraPrecos } from "@/lib/chefes/painel/conselho-precos";
import { custoDoServico, type CustoServico } from "@/lib/chefes/painel/custo-servico";
import { formatarMoeda } from "@/lib/format";

type ServicoBase = { id: string; duracaoMinutos: number };

/** Exemplo (sem plano): conta de um negócio fictício sobre as durações reais. */
export function leituraExemplo(servicos: ServicoBase[]): LeituraPrecos {
  const custoHora = 38;
  const comissaoPct = 40;
  return {
    estado: "ok",
    fixos: 3200,
    horas: 84,
    comissaoPct,
    custoHora,
    porServico: Object.fromEntries(servicos.map((s) => [s.id, custoDoServico(custoHora, s.duracaoMinutos, comissaoPct)])),
  };
}

export function ConselhoCustoHora({
  leitura,
  financeiroHref,
  atendimentosHref,
}: {
  leitura: LeituraPrecos | null;
  financeiroHref: string;
  atendimentosHref: string;
}) {
  // Sem leitura (unidade ainda sem escopo) o Conselho continua: falta o mesmo dado.
  const l: LeituraPrecos = leitura ?? { estado: "sem_contas" };
  return (
    <section data-chefe="conselho" aria-label="Conselho" className="border-b border-border px-5 py-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <SeloChefe id="conselho" />
        <MarcaExemplo />
      </div>
      {l.estado === "ok" ? (
        <div className="mt-3 flex flex-wrap items-end gap-x-6 gap-y-2">
          <p className="text-3xl font-bold leading-none tabular-nums text-[var(--chefe)]">
            {formatarMoeda(l.custoHora)}
            <span className="ml-1 text-base font-semibold text-foreground">por hora atendida</span>
          </p>
          <p className="text-[15px] text-muted">
            {formatarMoeda(l.fixos)} de contas fixas ÷ {l.horas.toLocaleString("pt-BR")} h atendidas em 30 dias
            {l.comissaoPct ? ` · comissão média ${l.comissaoPct}%` : ""}
          </p>
        </div>
      ) : l.estado === "sem_contas" ? (
        <FaltaChefe
          id="conselho"
          className="mt-3"
          texto="Cadastre suas contas fixas e eu digo se cada serviço dá lucro."
          rotulo="Cadastrar contas fixas"
          href={financeiroHref}
        />
      ) : (
        <FaltaChefe
          id="conselho"
          className="mt-3"
          texto={`Registre os atendimentos e eu calculo quanto custa a sua hora. Por enquanto são ${l.horas.toLocaleString("pt-BR")} h nos últimos 30 dias; preciso de 8 h.`}
          rotulo="Registrar atendimentos"
          href={atendimentosHref}
        />
      )}
    </section>
  );
}

/** Medidor do serviço: barra do preço com a marca do custo do tempo. */
export function MedidorServico({
  tenantSlug,
  servicoId,
  nome,
  preco,
  custo,
}: {
  tenantSlug: string;
  servicoId: string;
  nome: string;
  preco: number;
  custo: CustoServico | undefined;
}) {
  const { modo, abrirAviso } = useChefes();
  const router = useRouter();
  const [salvando, startSalvar] = useTransition();
  if (!custo || preco <= 0) return null;
  const abaixo = preco < custo.minimo;
  const escala = Math.max(preco, custo.minimo) * 1.1;
  const pct = (v: number) => `${Math.min(100, (v / escala) * 100)}%`;

  function ajustar() {
    if (!custo) return;
    if (modo === "exemplo") {
      abrirAviso();
      return;
    }
    startSalvar(async () => {
      const r = await atualizarPrecoServico(tenantSlug, servicoId, custo.sugerido);
      if (r.success) {
        toast.success(`${nome} agora paga o próprio tempo.`);
        router.refresh();
      } else toast.error(r.message);
    });
  }

  return (
    <span data-chefe="conselho" className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1" onClick={(e) => e.stopPropagation()}>
      <span
        className="relative block h-2.5 w-32 rounded-full bg-[color-mix(in_srgb,var(--foreground)_8%,transparent)]"
        role="img"
        aria-label={`Preço ${formatarMoeda(preco)}; o tempo deste serviço custa ${formatarMoeda(custo.minimo)} com a comissão`}
      >
        <span
          className={`absolute inset-y-0 left-0 rounded-full ${abaixo ? "bg-[var(--error)]" : "bg-[var(--chefe)]"}`}
          style={{ width: pct(preco) }}
        />
        <span className="absolute -inset-y-1 w-0.5 rounded bg-foreground" style={{ left: pct(custo.minimo) }} aria-hidden="true" />
      </span>
      {abaixo ? (
        <button
          type="button"
          onClick={ajustar}
          disabled={salvando}
          className="min-h-9 text-[15px] font-semibold text-[var(--chefe)] underline underline-offset-4 disabled:opacity-60"
        >
          {salvando ? "Ajustando…" : `Não paga o tempo · ajustar para ${formatarMoeda(custo.sugerido)}`}
        </button>
      ) : (
        <span className="text-[15px] tabular-nums text-muted">{formatarMoeda(preco - custo.minimo)} acima do custo</span>
      )}
    </span>
  );
}
