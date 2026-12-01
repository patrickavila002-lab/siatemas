"use client";

/**
 * Negociador Trato dentro de cada plano do Clube: quem já gasta mais do que
 * o plano custa, em barras (gasto do período × marca do preço do plano), e
 * um toque para a oferta pronta no WhatsApp.
 */
import { useState } from "react";
import { toast } from "sonner";

import { gerarOfertaClubeAcao, marcarOfertaEnviadaAcao } from "@/actions/tenant/chefes-clube";
import { FaltaChefe, MarcaExemplo, SeloChefe, SimboloChefe, useChefes, useGerar } from "@/components/chefes/chefe-ui";
import type { CandidatoClube, VitoriaClube } from "@/lib/chefes/painel/trato-clube";
import { formatarMoeda } from "@/lib/format";
import { buildWhatsAppLink } from "@/lib/whatsapp";

export const EXEMPLO_CANDIDATOS: CandidatoClube[] = [
  { clienteId: "ex1", nome: "Rafael Souza", telefone: "", gastoPorPeriodo: 184, visitas: 6 },
  { clienteId: "ex2", nome: "Bruno Lima", telefone: "", gastoPorPeriodo: 150, visitas: 5 },
  { clienteId: "ex3", nome: "Diego Alves", telefone: "", gastoPorPeriodo: 122, visitas: 4 },
];

function Candidato({
  tenantSlug,
  planoId,
  preco,
  maior,
  c,
}: {
  tenantSlug: string;
  planoId: string;
  preco: number;
  maior: number;
  c: CandidatoClube;
}) {
  const { gerar, gerando } = useGerar();
  const [oferta, setOferta] = useState<{ execucaoId: string; texto: string } | null>(null);
  const primeiro = c.nome.trim().split(/\s+/)[0] || c.nome;
  const pct = (v: number) => `${Math.min(100, (v / maior) * 100)}%`;

  async function oferecer() {
    const r = await gerar(() => gerarOfertaClubeAcao(tenantSlug, planoId, c.clienteId));
    if (r) setOferta(r);
  }

  function enviar() {
    if (!oferta) return;
    const link = buildWhatsAppLink(c.telefone, oferta.texto);
    if (!link) {
      toast.error("Telefone inválido para abrir o WhatsApp.");
      return;
    }
    void marcarOfertaEnviadaAcao(tenantSlug, oferta.execucaoId);
    window.open(link, "_blank", "noopener,noreferrer");
  }

  return (
    <li className="py-3">
      <div className="grid grid-cols-[minmax(0,7.5rem)_1fr_auto] items-center gap-3">
        <span className="truncate text-[15px] font-semibold text-foreground">{primeiro}</span>
        <span
          className="relative block h-4"
          role="img"
          aria-label={`${primeiro} gasta ${formatarMoeda(c.gastoPorPeriodo)} por período; o plano custa ${formatarMoeda(preco)}`}
        >
          <span
            className="absolute inset-y-0.5 left-0 rounded-full bg-[var(--chefe)]"
            style={{ width: pct(c.gastoPorPeriodo) }}
          />
          <span
            className="absolute -inset-y-0.5 w-0.5 rounded bg-foreground"
            style={{ left: pct(preco) }}
            aria-hidden="true"
          />
        </span>
        <button
          type="button"
          onClick={oferecer}
          disabled={gerando}
          aria-busy={gerando}
          className="min-h-11 rounded-lg border border-[var(--chefe-linha)] px-3 text-[15px] font-semibold text-[var(--chefe)] disabled:opacity-70"
        >
          {gerando ? <span className="chefe-gerando">Escrevendo…</span> : oferta ? "Outra" : "Oferecer"}
        </button>
      </div>
      <p className="mt-1 pl-0 text-[15px] tabular-nums text-muted sm:pl-[8.25rem]">
        gasta {formatarMoeda(c.gastoPorPeriodo)} · {c.visitas} visitas
      </p>
      {oferta ? (
        <div className="mt-2 sm:pl-[8.25rem]">
          <label className="sr-only" htmlFor={`oferta-${c.clienteId}`}>
            Oferta para {primeiro}
          </label>
          <textarea
            id={`oferta-${c.clienteId}`}
            value={oferta.texto}
            onChange={(e) => setOferta({ ...oferta, texto: e.target.value })}
            rows={4}
            className="w-full rounded-lg border border-border bg-surface p-3 text-[15px] text-foreground"
          />
          <button
            type="button"
            onClick={enviar}
            className="mt-2 min-h-11 rounded-lg bg-[var(--chefe)] px-4 text-[15px] font-semibold text-surface"
          >
            Abrir WhatsApp de {primeiro}
          </button>
        </div>
      ) : null}
    </li>
  );
}

/** Linha do Trato dentro do plano: fechada mostra quantos; aberta, as barras. */
export function TratoNoPlano({
  tenantSlug,
  planoId,
  preco,
  duracaoDias,
  candidatos,
  ativo,
  atendimentosHref,
  onAtivar,
}: {
  tenantSlug: string;
  planoId: string;
  preco: number;
  duracaoDias: number;
  candidatos: CandidatoClube[];
  ativo: boolean;
  atendimentosHref: string;
  onAtivar: () => void;
}) {
  const { modo } = useChefes();
  const [aberto, setAberto] = useState(modo === "exemplo");
  if (!candidatos.length) {
    return (
      <FaltaChefe
        id="trato"
        className="border-t border-[var(--chefe-linha)] bg-[var(--chefe-suave)] px-5 py-3"
        {...(!ativo
          ? {
              texto: "Plano pausado. Ative e eu procuro quem já gasta mais do que ele custa.",
              rotulo: "Ativar plano",
              onClick: onAtivar,
            }
          : {
              texto: `Ninguém ainda gasta mais do que ${formatarMoeda(preco)} a cada ${duracaoDias} dias nos serviços deste plano. Registre os atendimentos e eu aviso quem compensa.`,
              rotulo: "Registrar atendimentos",
              href: atendimentosHref,
            })}
      />
    );
  }
  const maior = Math.max(preco, ...candidatos.map((c) => c.gastoPorPeriodo)) * 1.08;

  return (
    <div data-chefe="trato" className="border-t border-[var(--chefe-linha)] bg-[var(--chefe-suave)] px-5 py-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setAberto((a) => !a)}
          aria-expanded={aberto}
          className="inline-flex min-h-11 items-center gap-2 text-left text-[15px] font-semibold text-[var(--chefe)]"
        >
          <SimboloChefe id="trato" />
          {candidatos.length === 1
            ? "1 cliente já paga mais do que este plano custa"
            : `${candidatos.length} clientes já pagam mais do que este plano custa`}
          <span aria-hidden="true">{aberto ? "▴" : "▾"}</span>
        </button>
        <MarcaExemplo />
      </div>
      {aberto ? (
        <>
          <p className="text-[15px] text-muted">
            Gasto a cada {duracaoDias} dias nos serviços do plano. O traço é o preço do plano ({formatarMoeda(preco)}).
          </p>
          <ul className="divide-y divide-[var(--chefe-linha)]">
            {candidatos.map((c) => (
              <Candidato key={c.clienteId} tenantSlug={tenantSlug} planoId={planoId} preco={preco} maior={maior} c={c} />
            ))}
          </ul>
        </>
      ) : null}
    </div>
  );
}

/** Sem plano nenhum: o Trato diz o que falta para ele trabalhar. */
export function TratoSemPlano({ novoHref }: { novoHref: string }) {
  return (
    <FaltaChefe
      id="trato"
      className="border-b border-[var(--chefe-linha)] bg-[var(--chefe-suave)] px-5 py-3"
      texto="Crie um plano e eu mostro quem já gasta mais avulso do que ele custa, com a oferta pronta."
      rotulo="Criar plano"
      href={novoHref}
    />
  );
}

/** Vitória: quem entrou no clube depois da oferta do Trato. */
export function VitoriasClube({ vitorias }: { vitorias: VitoriaClube[] }) {
  if (!vitorias.length) return null;
  return (
    <div
      data-chefe="trato"
      className="chefe-vitoria flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-[var(--chefe-linha)] bg-[var(--chefe-suave)] px-5 py-3"
    >
      <SeloChefe id="trato" />
      <p className="text-[15px] text-foreground">
        {vitorias.slice(0, 3).map((v, i) => (
          <span key={v.clienteId}>
            {i ? " · " : ""}
            <strong className="font-semibold">{v.nome}</strong> entrou no {v.plano}
          </span>
        ))}{" "}
        <span className="text-muted">depois da oferta</span>
      </p>
    </div>
  );
}
