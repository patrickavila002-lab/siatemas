"use client";

/**
 * Balança de notas das Avaliações: uma barra por nota, e dentro dela, na cor
 * da Editora Pauta, as que ainda esperam resposta (o trabalho dela).
 * Avaliação boa recente aparece como vitória.
 */
import { FaltaChefe, MarcaExemplo, SeloChefe, useChefes } from "@/components/chefes/chefe-ui";
import type { BalancaNotas } from "@/lib/chefes/painel/pauta-avaliacoes";

const EXEMPLO: BalancaNotas = {
  linhas: [
    { nota: 5, total: 38, semResposta: 6 },
    { nota: 4, total: 9, semResposta: 2 },
    { nota: 3, total: 2, semResposta: 1 },
    { nota: 2, total: 0, semResposta: 0 },
    { nota: 1, total: 1, semResposta: 1 },
  ],
  media: 4.7,
  novas: [{ id: "ex", autor: "Camila", nota: 5, criadaEm: "" }],
};

const decimal = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

const VAZIA: BalancaNotas = {
  linhas: [5, 4, 3, 2, 1].map((nota) => ({ nota, total: 0, semResposta: 0 })),
  media: null,
  novas: [],
};

export function BalancaNotasChefe({ balanca, novaHref }: { balanca: BalancaNotas | null; novaHref: string }) {
  const { modo } = useChefes();
  const b = modo === "exemplo" ? EXEMPLO : (balanca ?? VAZIA);
  const maior = Math.max(1, ...b.linhas.map((l) => l.total));
  const esperando = b.linhas.reduce((a, l) => a + l.semResposta, 0);
  const total = b.linhas.reduce((a, l) => a + l.total, 0);

  return (
    <section data-chefe="pauta" aria-label="Notas e respostas" className="border-b border-border px-5 py-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <SeloChefe
          id="pauta"
          detalhe={!total ? "sem avaliações" : esperando ? `${esperando} esperando resposta` : "tudo respondido"}
        />
        <MarcaExemplo />
      </div>

      <div className="grid gap-5 sm:grid-cols-[auto_1fr] sm:items-center">
        <p className="text-5xl font-bold leading-none tabular-nums text-foreground">
          {b.media === null ? "—" : decimal.format(b.media)}
          <span className="ml-1 text-base font-medium text-muted">de 5</span>
        </p>

        <ul className="space-y-2">
          {b.linhas.map((l) => (
            <li key={l.nota} className="grid grid-cols-[2.5rem_1fr_auto] items-center gap-3 text-[15px]">
              <span className="font-semibold tabular-nums text-foreground">{l.nota}★</span>
              <span
                className="relative block h-3 overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--foreground)_7%,transparent)]"
                role="img"
                aria-label={`${l.total} com nota ${l.nota}, ${l.semResposta} sem resposta`}
              >
                <span
                  className="absolute inset-y-0 left-0 flex rounded-full bg-[color-mix(in_srgb,var(--foreground)_32%,transparent)]"
                  style={{ width: `${(l.total / maior) * 100}%` }}
                >
                  {l.total ? (
                    <span
                      className="ml-auto h-full rounded-r-full bg-[var(--chefe)]"
                      style={{ width: `${(l.semResposta / l.total) * 100}%` }}
                    />
                  ) : null}
                </span>
              </span>
              <span className="min-w-[5.5rem] text-right tabular-nums text-muted">
                {l.total}
                {l.semResposta ? (
                  <span className="text-[var(--chefe)]"> · {l.semResposta} sem</span>
                ) : null}
              </span>
            </li>
          ))}
        </ul>
      </div>

      {!total ? (
        <FaltaChefe
          id="pauta"
          className="mt-4"
          texto="Cadastre as avaliações que você já recebeu e eu escrevo a resposta de cada uma."
          rotulo="Cadastrar avaliação"
          href={novaHref}
        />
      ) : null}

      {b.novas.length ? (
        <p className="chefe-vitoria mt-4 flex flex-wrap items-center gap-2 rounded-lg border border-[var(--chefe-linha)] bg-[var(--chefe-suave)] px-3 py-2 text-[15px] text-foreground">
          <strong className="font-semibold text-[var(--chefe)]">Avaliação nova</strong>
          {b.novas.map((n) => `${n.autor} deu ${n.nota} estrelas`).join(" · ")}
          {modo === "real" ? <span className="text-muted">nos últimos 7 dias</span> : null}
        </p>
      ) : null}
    </section>
  );
}
