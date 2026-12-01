"use client";

/**
 * Peças comuns dos chefes dentro do painel: símbolo, selo, aviso de assinar
 * e o botão que gera (respeita exemplo / liberação / quem pode gerar).
 * Cor: var(--chefe) do wrapper com data-chefe (globals.css).
 */
import Link from "next/link";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { toast } from "sonner";

import { CHEFES_PAINEL, type IdChefe } from "@/lib/chefes/identidade";
import type { AcessoChefes } from "@/lib/chefes/painel/tipos";

export function SimboloChefe({ id, tamanho = 18 }: { id: IdChefe; tamanho?: number }) {
  return (
    <svg
      width={tamanho}
      height={tamanho}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={CHEFES_PAINEL[id].simbolo} />
    </svg>
  );
}

/** Marca do chefe: quadrado na cor dele + nome. Fica dentro de [data-chefe]. */
export function SeloChefe({ id, detalhe }: { id: IdChefe; detalhe?: string }) {
  return (
    <span className="inline-flex items-center gap-2 text-[15px] font-semibold leading-none text-[var(--chefe)]">
      <span className="grid size-7 place-items-center rounded-md border border-[var(--chefe-linha)] bg-[var(--chefe-suave)]">
        <SimboloChefe id={id} tamanho={16} />
      </span>
      {CHEFES_PAINEL[id].nome}
      {detalhe ? <span className="font-medium text-muted">· {detalhe}</span> : null}
    </span>
  );
}

/**
 * O chefe sem dado suficiente: continua no lugar, diz o que falta para ele
 * trabalhar e leva até lá. Nunca esconder o chefe por falta de dado.
 */
export function FaltaChefe({
  id,
  texto,
  rotulo,
  href,
  onClick,
  className = "",
}: {
  id: IdChefe;
  texto: ReactNode;
  rotulo: string;
  href?: string;
  onClick?: () => void;
  className?: string;
}) {
  const botao =
    "inline-flex min-h-11 shrink-0 items-center justify-center rounded-lg border border-[var(--chefe-linha)] bg-surface px-4 text-[15px] font-semibold text-[var(--chefe)]";
  return (
    <div data-chefe={id} className={`flex flex-wrap items-center justify-between gap-3 ${className}`}>
      <p className="flex min-w-0 flex-1 basis-64 items-start gap-2 text-[15px] leading-snug text-foreground">
        <span className="mt-0.5 shrink-0 text-[var(--chefe)]">
          <SimboloChefe id={id} tamanho={18} />
        </span>
        <span>{texto}</span>
      </p>
      {href ? (
        <Link href={href} className={botao}>
          {rotulo}
        </Link>
      ) : (
        <button type="button" onClick={onClick} className={botao}>
          {rotulo}
        </button>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Acesso + aviso de assinar
// ---------------------------------------------------------------------------

type Contexto = AcessoChefes & { abrirAviso: () => void };

const Ctx = createContext<Contexto>({
  modo: "exemplo",
  podeGerar: false,
  planos: [],
  abrirAviso: () => {},
});

export function useChefes(): Contexto {
  return useContext(Ctx);
}

const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export function ProvedorChefes({ acesso, children }: { acesso: AcessoChefes; children: ReactNode }) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const [aberto, setAberto] = useState(false);
  const abrirAviso = useCallback(() => setAberto(true), []);
  const valor = useMemo(() => ({ ...acesso, abrirAviso }), [acesso, abrirAviso]);

  useEffect(() => {
    const d = dialogo.current;
    if (!d) return;
    if (aberto && !d.open) d.showModal();
    if (!aberto && d.open) d.close();
  }, [aberto]);

  return (
    <Ctx.Provider value={valor}>
      {children}
      {acesso.modo === "exemplo" ? (
        <dialog
          ref={dialogo}
          aria-labelledby="chefes-aviso-titulo"
          onClose={() => setAberto(false)}
          onClick={(e) => {
            if (e.target === e.currentTarget) setAberto(false);
          }}
          className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-2xl border border-border bg-surface p-0 text-foreground shadow-card backdrop:bg-black/50"
        >
          <div className="p-6">
            <p className="text-[15px] font-semibold text-muted">Exemplo</p>
            <h2 id="chefes-aviso-titulo" className="mt-1 text-xl font-bold">
              Para os chefes trabalharem no seu negócio, assine um plano.
            </h2>
            <p className="mt-2 text-[15px] leading-relaxed text-muted">
              O que aparece agora é um exemplo. Com o plano, eles leem a sua agenda, os seus clientes e o seu caixa, e
              entregam o trabalho pronto para um toque.
            </p>
            {acesso.planos.length ? (
              <ul className="mt-5 space-y-3">
                {acesso.planos.map((p) => (
                  <li
                    key={p.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border p-4"
                  >
                    <div className="min-w-0">
                      <p className="text-base font-semibold">{p.nome}</p>
                      <p className="text-[15px] text-muted">{p.descricao}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-base font-bold tabular-nums">
                        {p.precoOriginal > p.preco ? (
                          <s className="mr-1 font-normal text-muted">{moeda.format(p.precoOriginal)}</s>
                        ) : null}
                        {moeda.format(p.preco)}
                        <span className="text-[15px] font-normal text-muted">/mês</span>
                      </span>
                      <Link
                        href={`/checkout/${p.id}`}
                        className="rounded-lg bg-foreground px-4 py-2.5 text-[15px] font-semibold text-surface"
                      >
                        Assinar
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-[15px] text-muted">
                Os planos estão sendo atualizados. Fale com o suporte para assinar.
              </p>
            )}
            <button
              type="button"
              onClick={() => setAberto(false)}
              className="mt-5 min-h-11 text-[15px] font-semibold text-muted hover:text-foreground"
            >
              Agora não
            </button>
          </div>
        </dialog>
      ) : null}
    </Ctx.Provider>
  );
}

/** Faixa curta "exemplo" para quando a forma mostra dados de exemplo. */
export function MarcaExemplo() {
  const { modo, abrirAviso } = useChefes();
  if (modo !== "exemplo") return null;
  return (
    <button
      type="button"
      onClick={abrirAviso}
      className="min-h-9 rounded-full border border-[var(--chefe-linha)] px-3 text-[15px] font-semibold text-[var(--chefe)]"
    >
      Exemplo · ver no meu negócio
    </button>
  );
}

/**
 * Roda `acao` só quando pode. Exemplo → aviso de assinar; plano liberado (ou
 * SUPER_ADMIN) → roda na chave da Vellum IA. `semModelo`: ação que não chama a
 * IA (ex.: buscar no Maps e preencher campos).
 */
export function useGerar(opts: { semModelo?: boolean } = {}) {
  const { modo, podeGerar, abrirAviso } = useChefes();
  const semModelo = opts.semModelo === true;
  const [gerando, setGerando] = useState(false);
  const gerar = useCallback(
    async <T,>(acao: () => Promise<{ ok: true; dados: T } | { ok: false; erro: string }>): Promise<T | null> => {
      if (modo === "exemplo") {
        abrirAviso();
        return null;
      }
      if (!podeGerar && !semModelo) return null;
      setGerando(true);
      try {
        const r = await acao();
        if (!r.ok) {
          toast.error(r.erro);
          return null;
        }
        return r.dados;
      } catch {
        toast.error("Não deu para gerar agora. Tente de novo.");
        return null;
      } finally {
        setGerando(false);
      }
    },
    [modo, podeGerar, abrirAviso, semModelo],
  );
  return { gerar, gerando };
}
