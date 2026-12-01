/**
 * Norte no Painel: sempre presente, o único bloco preenchido na cor da Vellum IA
 * (--ember, a mesma do botão principal). Mostra a ação da semana que mais
 * vale em R$ e o ranking das outras; sem nenhuma ação em R$, o passo que mais
 * destrava os outros chefes, com o botão que leva até lá. Vitórias no rodapé.
 * Sem plano: o mesmo bloco com um exemplo.
 */
import Link from "next/link";
import type { CSSProperties } from "react";

import { MarcaExemplo, SimboloChefe } from "@/components/chefes/chefe-ui";
import { CHEFES_PAINEL } from "@/lib/chefes/identidade";
import type { LeituraNorte, PassoNorte } from "@/lib/chefes/painel/norte-painel";

const reais = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

/** Sem plano: o que o Norte faria num negócio de exemplo. */
const EXEMPLO: LeituraNorte = {
  candidatas: [
    {
      chave: "sumidos",
      chefe: "trato",
      titulo: "Chamar de volta 7 clientes sumidos",
      valor: 840,
      conta: "7 sem vir há 60+ dias × ticket médio de R$ 120",
      acao: "Abrir os sumidos",
      caminho: "/clientes?aba=sumidos",
    },
    {
      chave: "faltas",
      chefe: "rotina",
      titulo: "Lembrar quem costuma faltar (4 faltas em 30 dias)",
      valor: 480,
      conta: "",
      acao: "Abrir a agenda",
      caminho: "/agenda",
    },
    {
      chave: "preco",
      chefe: "conselho",
      titulo: "Ajustar 2 serviços que não pagam o próprio tempo",
      valor: 210,
      conta: "",
      acao: "Ver nos Serviços",
      caminho: "/catalogo",
    },
  ],
  passo: null,
  vitorias: [],
};

// Dentro do bloco cheio, os chefes e o selo "Exemplo" ficam em branco.
const TINTA = {
  "--chefe": "var(--accent-contrast, #ffffff)",
  "--chefe-linha": "color-mix(in srgb, var(--accent-contrast, #ffffff) 45%, transparent)",
} as CSSProperties;

const BOTAO =
  "inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[var(--accent-contrast,#ffffff)] px-4 text-[15px] font-semibold text-[var(--ember)]";

function Passo({ passo, resolver }: { passo: PassoNorte; resolver: (caminho: string) => string }) {
  return (
    <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <p className="text-lg font-bold leading-snug">{passo.titulo}</p>
        <p className="mt-1 text-[15px] opacity-90">{passo.texto}</p>
        {passo.destrava.length ? (
          <ul className="mt-2 flex flex-wrap gap-2" aria-label="Chefes que começam a trabalhar">
            {passo.destrava.map((id) => (
              <li
                key={id}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--chefe-linha)] px-2.5 py-0.5 text-[15px] font-semibold"
              >
                <SimboloChefe id={id} tamanho={14} />
                {CHEFES_PAINEL[id].nome}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      <Link href={resolver(passo.caminho)} className={BOTAO}>
        {passo.acao}
      </Link>
    </div>
  );
}

export function NortePainel({
  leitura,
  exemplo = false,
  resolver,
}: {
  /** null: a leitura falhou; o Norte continua, com o passo "em dia". */
  leitura: LeituraNorte | null;
  exemplo?: boolean;
  resolver: (caminho: string) => string;
}) {
  const l: LeituraNorte = exemplo ? EXEMPLO : (leitura ?? { candidatas: [], passo: null, vitorias: [] });
  // Ação em R$ manda; sem ela, o passo que destrava; sem passo (tudo cadastrado),
  // a ação sem valor (ex.: responder avaliações); sem nada, "em dia".
  const temValor = l.candidatas.some((c) => c.valor > 0);
  const [primeira, ...resto] = temValor || !l.passo ? l.candidatas : [];
  const comValor = l.candidatas.filter((c) => c.valor > 0);
  const passo: PassoNorte | null =
    primeira || l.passo
      ? l.passo
      : {
          chave: "em_dia",
          titulo: "Nada parado por enquanto",
          texto: "Os chefes leem a agenda todo dia. Quando acharem dinheiro parado, a ação aparece aqui.",
          acao: "Abrir a agenda",
          caminho: "/agenda",
          destrava: [],
        };
  const maior = Math.max(1, ...comValor.map((c) => c.valor));

  return (
    <section
      aria-label="Norte"
      style={TINTA}
      className="rounded-2xl bg-[var(--ember)] p-4 text-[var(--accent-contrast,#ffffff)] shadow-[0_6px_20px_color-mix(in_srgb,var(--ember)_28%,transparent)] sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="inline-flex items-center gap-2 text-[15px] font-semibold opacity-90">
          <SimboloChefe id="norte" tamanho={18} />
          Norte · {primeira ? "a ação desta semana" : "o passo que mais destrava"}
        </p>
        {exemplo ? <MarcaExemplo /> : null}
      </div>

      {primeira ? (
        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <p className="text-lg font-bold leading-snug">{primeira.titulo}</p>
            <p className="mt-1 text-[15px] opacity-90">
              {primeira.valor > 0 ? (
                <strong className="mr-1 text-xl font-bold tabular-nums opacity-100">{reais(primeira.valor)}</strong>
              ) : null}
              {primeira.conta}
            </p>
          </div>
          <Link href={resolver(primeira.caminho)} className={BOTAO}>
            <SimboloChefe id={primeira.chefe} tamanho={16} />
            {primeira.acao}
          </Link>
        </div>
      ) : passo ? (
        <Passo passo={passo} resolver={resolver} />
      ) : null}

      {primeira && resto.length ? (
        <ol
          className="mt-4 space-y-2 border-t border-[var(--chefe-linha)] pt-3"
          aria-label="Próximas ações"
        >
          {resto.map((c) => (
            <li key={c.chave}>
              <Link
                href={resolver(c.caminho)}
                className="grid min-h-11 grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 rounded-lg py-1 hover:bg-white/10"
              >
                <span className="inline-flex min-w-0 items-center gap-2 text-[15px]">
                  <SimboloChefe id={c.chefe} tamanho={14} />
                  <span className="truncate">{c.titulo}</span>
                </span>
                <span className="text-[15px] tabular-nums opacity-90">
                  {c.valor > 0 ? reais(c.valor) : CHEFES_PAINEL[c.chefe].nome}
                </span>
                <span className="col-span-2 block h-1.5 rounded-full bg-white/25">
                  <span
                    className="block h-full rounded-full bg-[var(--accent-contrast,#ffffff)]"
                    style={{ width: `${Math.max(4, (c.valor / maior) * 100)}%` }}
                  />
                </span>
              </Link>
            </li>
          ))}
        </ol>
      ) : null}

      {l.vitorias.length ? (
        <p className="chefe-vitoria mt-3 border-t border-[var(--chefe-linha)] pt-3 text-[15px] font-semibold">
          Nos últimos 90 dias: {l.vitorias.join(" · ")}
        </p>
      ) : null}
    </section>
  );
}
