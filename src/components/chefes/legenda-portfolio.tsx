"use client";

/**
 * Editora Pauta no card do Portfólio: um toque e a legenda do Instagram
 * aparece já montada como post (foto + texto), pronta para copiar.
 */
import { useState } from "react";
import { toast } from "sonner";

import { gerarLegendaPortfolioAcao, marcarLegendaUsadaAcao } from "@/actions/tenant/chefes-portfolio";
import { MarcaExemplo, SeloChefe, SimboloChefe, useChefes, useGerar } from "@/components/chefes/chefe-ui";

const EXEMPLO =
  "Pele que respira de novo.\n\nLimpeza de pele profunda, sem pressa e sem marcar o rosto. O antes e depois fala sozinho.\n\nQuer o seu horário? Link na bio.\n\n#limpezadepele #estetica #muriae";

export function LegendaPortfolio({
  tenantSlug,
  itemId,
  foto,
  nomeNegocio,
}: {
  tenantSlug: string;
  itemId: string;
  foto: string;
  nomeNegocio: string;
}) {
  const { modo } = useChefes();
  const { gerar, gerando } = useGerar();
  const [aberto, setAberto] = useState(false);
  const [legenda, setLegenda] = useState<{ execucaoId: string | null; texto: string } | null>(null);

  async function escrever() {
    if (modo === "exemplo") {
      setLegenda({ execucaoId: null, texto: EXEMPLO });
      setAberto(true);
      return;
    }
    const r = await gerar(() => gerarLegendaPortfolioAcao(tenantSlug, itemId));
    if (r) {
      setLegenda(r);
      setAberto(true);
    }
  }

  async function copiar() {
    if (!legenda) return;
    try {
      await navigator.clipboard.writeText(legenda.texto);
      toast.success("Legenda copiada. É só colar no Instagram.");
      if (legenda.execucaoId) void marcarLegendaUsadaAcao(tenantSlug, legenda.execucaoId);
    } catch {
      toast.error("Não deu para copiar. Selecione o texto e copie.");
    }
  }

  return (
    <div data-chefe="pauta">
      <button
        type="button"
        onClick={legenda ? () => setAberto(true) : escrever}
        disabled={gerando}
        aria-busy={gerando}
        className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-[var(--chefe-linha)] bg-[var(--chefe-suave)] px-3 text-[15px] font-semibold text-[var(--chefe)] disabled:opacity-70"
      >
        <SimboloChefe id="pauta" tamanho={16} />
        {gerando ? <span className="chefe-gerando">Escrevendo a legenda…</span> : legenda ? "Ver legenda" : "Legenda para o Instagram"}
      </button>

      {aberto && legenda ? (
        <div
          className="fixed inset-0 z-[60] flex items-end justify-center bg-black/50 sm:items-center sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setAberto(false);
          }}
        >
          <div
            data-chefe="pauta"
            role="dialog"
            aria-label="Legenda da Editora Pauta"
            className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-2xl border border-border bg-surface sm:rounded-2xl"
          >
            <div className="flex items-center justify-between gap-2 px-4 py-3">
              <SeloChefe id="pauta" />
              <span className="flex items-center gap-2">
                <MarcaExemplo />
                <button
                  type="button"
                  onClick={() => setAberto(false)}
                  className="min-h-11 px-2 text-[15px] text-muted hover:text-foreground"
                >
                  Fechar
                </button>
              </span>
            </div>
            {/* Prévia do post: como vai ficar no feed. */}
            <article className="border-y border-border">
              <p className="px-4 py-2 text-[15px] font-semibold text-foreground">{nomeNegocio}</p>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={foto} alt="Foto do trabalho" className="aspect-square w-full object-cover" />
              <label htmlFor={`legenda-${itemId}`} className="sr-only">
                Legenda
              </label>
              <textarea
                id={`legenda-${itemId}`}
                value={legenda.texto}
                onChange={(e) => setLegenda({ ...legenda, texto: e.target.value })}
                rows={7}
                className="block w-full resize-y border-0 bg-surface px-4 py-3 text-[15px] leading-relaxed text-foreground focus:outline-none"
              />
            </article>
            <div className="flex flex-wrap gap-3 px-4 py-3">
              <button
                type="button"
                onClick={copiar}
                className="min-h-11 rounded-lg bg-[var(--chefe)] px-4 text-[15px] font-semibold text-surface"
              >
                Copiar legenda
              </button>
              <button
                type="button"
                onClick={escrever}
                disabled={gerando}
                className="min-h-11 px-2 text-[15px] font-semibold text-[var(--chefe)] disabled:opacity-70"
              >
                {gerando ? <span className="chefe-gerando">Escrevendo…</span> : "Escrever outra"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
