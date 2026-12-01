"use client";

/**
 * Gerente Rotina dentro do card do horário: a fileira das últimas visitas
 * do cliente (veio · faltou · cancelou) e, para quem já faltou e ainda vai
 * vir, um lembrete pronto no WhatsApp. Tudo em código.
 */
import Link from "next/link";
import type { MouseEvent } from "react";
import { toast } from "sonner";

import { SimboloChefe, useChefes } from "@/components/chefes/chefe-ui";
import type { LeituraRotinaDia, PontoHistorico, RiscoAgendamento } from "@/lib/chefes/painel/rotina-agenda";
import { buildWhatsAppLink } from "@/lib/whatsapp";

const ROTULO: Record<PontoHistorico, string> = { C: "veio", F: "faltou", X: "cancelou" };

export function FileiraPresenca({ historico }: { historico: PontoHistorico[] }) {
  const resumo = historico.map((h) => ROTULO[h]).join(", ");
  return (
    <span className="inline-flex items-center gap-1" role="img" aria-label={`Últimas visitas: ${resumo}`}>
      {historico.map((h, i) =>
        h === "C" ? (
          <span key={i} className="size-2.5 rounded-full bg-foreground/70" />
        ) : h === "F" ? (
          <svg key={i} width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" className="text-[var(--chefe)]">
            <path d="M2 2l8 8M10 2 2 10" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
          </svg>
        ) : (
          <span key={i} className="size-2.5 rounded-full border-2 border-foreground/40" />
        ),
      )}
    </span>
  );
}

function quando(dateKey: string, hojeKey: string): string {
  const [a, m, d] = dateKey.split("-").map(Number);
  const [ha, hm, hd] = hojeKey.split("-").map(Number);
  const dias = Math.round((Date.UTC(a, m - 1, d) - Date.UTC(ha, hm - 1, hd)) / 86_400_000);
  if (dias === 0) return "hoje";
  if (dias === 1) return "amanhã";
  return `dia ${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}`;
}

export function lembreteRotina(d: {
  nome: string;
  servico: string;
  dateKey: string;
  hojeKey: string;
  hora: string;
}): string {
  const primeiro = d.nome.trim().split(/\s+/)[0] || d.nome;
  return `Oi ${primeiro}! Passando para lembrar do seu horário de ${d.servico} ${quando(d.dateKey, d.hojeKey)} às ${d.hora}. Posso confirmar?`;
}

/** Linha do Gerente Rotina no card (só aparece para quem já faltou). */
export function RotinaNoCard({
  risco,
  nome,
  telefone,
  servico,
  dateKey,
  hojeKey,
  hora,
  futuro,
}: {
  risco: RiscoAgendamento | undefined;
  nome: string;
  telefone: string;
  servico: string;
  dateKey: string;
  hojeKey: string;
  hora: string;
  futuro: boolean;
}) {
  if (!risco || risco.faltas === 0) return null;
  const primeiro = nome.trim().split(/\s+/)[0] || nome;

  function lembrar(e: MouseEvent<HTMLButtonElement>) {
    e.stopPropagation();
    const link = buildWhatsAppLink(telefone, lembreteRotina({ nome, servico, dateKey, hojeKey, hora }));
    if (!link) {
      toast.error("Telefone inválido para abrir o WhatsApp.");
      return;
    }
    window.open(link, "_blank", "noopener,noreferrer");
  }

  return (
    <div
      data-chefe="rotina"
      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--chefe-linha)] bg-[var(--chefe-suave)] px-3 py-2"
    >
      <span className="inline-flex items-center gap-2 text-[15px] text-foreground">
        <span className="text-[var(--chefe)]">
          <SimboloChefe id="rotina" tamanho={16} />
        </span>
        <FileiraPresenca historico={risco.historico} />
        <span className="font-semibold">
          faltou {risco.faltas === 1 ? "1 vez" : `${risco.faltas} vezes`}
        </span>
      </span>
      {futuro ? (
        <button
          type="button"
          onClick={lembrar}
          className="min-h-11 rounded-lg bg-[var(--chefe)] px-3 text-[15px] font-semibold text-surface"
        >
          Lembrar {primeiro}
        </button>
      ) : null}
    </div>
  );
}

/**
 * Cabeçalho do dia: o Gerente Rotina sempre aparece. Exemplo sem plano;
 * sem presença marcada, diz o que falta e leva até lá; faltas caindo viram
 * vitória; senão, quantas faltas houve em 30 dias.
 */
export function RotinaNoDia({
  leitura,
  atendimentosHref,
}: {
  leitura: LeituraRotinaDia | null;
  atendimentosHref: string;
}) {
  const { modo, abrirAviso } = useChefes();
  const pilula =
    "inline-flex min-h-9 items-center gap-2 rounded-full border border-[var(--chefe-linha)] px-3 text-[15px] font-semibold text-[var(--chefe)]";
  if (modo === "exemplo") {
    return (
      <button type="button" data-chefe="rotina" onClick={abrirAviso} className={pilula}>
        <SimboloChefe id="rotina" tamanho={16} />
        <FileiraPresenca historico={["C", "F", "C", "F"]} />
        Exemplo · quem costuma faltar
      </button>
    );
  }
  if (!leitura) {
    return (
      <span data-chefe="rotina" className={`${pilula} chefe-gerando`} aria-label="Gerente Rotina lendo a agenda">
        <SimboloChefe id="rotina" tamanho={16} />
        Rotina
      </span>
    );
  }
  if (leitura.marcados60 === 0) {
    return (
      <span data-chefe="rotina" className="inline-flex flex-wrap items-center gap-2 text-[15px] text-foreground">
        <span className="inline-flex items-center gap-2">
          <span className="text-[var(--chefe)]">
            <SimboloChefe id="rotina" tamanho={16} />
          </span>
          Marque quem veio e quem faltou e eu aviso antes de quem costuma faltar.
        </span>
        <Link href={atendimentosHref} className={`${pilula} bg-surface`}>
          Marcar presença
        </Link>
      </span>
    );
  }
  if (leitura.faltasAnteriores30 > 0 && leitura.faltas30 < leitura.faltasAnteriores30) {
    return (
      <span
        data-chefe="rotina"
        className="chefe-vitoria inline-flex items-center gap-2 rounded-full border border-[var(--chefe-linha)] bg-[var(--chefe-suave)] px-3 py-1 text-[15px] font-semibold text-[var(--chefe)]"
      >
        <SimboloChefe id="rotina" tamanho={16} />
        Faltas caíram: {leitura.faltas30} em 30 dias (eram {leitura.faltasAnteriores30})
      </span>
    );
  }
  return (
    <span data-chefe="rotina" className={pilula}>
      <SimboloChefe id="rotina" tamanho={16} />
      {leitura.faltas30 === 0
        ? "Nenhuma falta em 30 dias"
        : `${leitura.faltas30} ${leitura.faltas30 === 1 ? "falta" : "faltas"} em 30 dias · quem falta aparece marcado`}
    </span>
  );
}
