"use client";

import { buscarClientes } from "@/actions/tenant/agenda";
import {
  registrarAtendimentoRapido,
  type RegistroRapidoResultado,
} from "@/actions/tenant/registro-rapido";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import type { ServicoRegistro } from "@/lib/painel-dinheiro";
import { ChevronDown, UserPlus, X } from "lucide-react";
import { useEffect, useId, useRef, useState, useTransition } from "react";

/**
 * Registro de atendimento em ~10 segundos: cliente, serviço, Registrar.
 * Já nasce concluído e com a receita lançada — atalho do painel, separado
 * da fila do módulo Atendimentos.
 */

type ClienteBusca = { id: string; nome: string; telefone: string };

const FORMAS = [
  { id: "PIX", rotulo: "Pix" },
  { id: "DINHEIRO", rotulo: "Dinheiro" },
  { id: "CARTAO", rotulo: "Cartão" },
] as const;

const INPUT =
  "w-full rounded-xl border border-concreto/15 bg-surface px-4 py-3 text-base text-concreto placeholder:text-aco/70 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25";

export function precoCurto(v: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: Number.isInteger(v) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(v);
}

export function RegistroRapidoModal({
  tenantSlug,
  servicos,
  ontem = false,
  onClose,
  onRegistrado,
}: {
  tenantSlug: string;
  servicos: ServicoRegistro[];
  /** Atendimento de ontem que ficou sem registro. */
  ontem?: boolean;
  onClose: () => void;
  onRegistrado: (r: RegistroRapidoResultado) => void;
}) {
  const tituloId = useId();
  const buscaRef = useRef<HTMLInputElement>(null);
  const [busca, setBusca] = useState("");
  const [sugestoes, setSugestoes] = useState<ClienteBusca[]>([]);
  const [cliente, setCliente] = useState<ClienteBusca | null>(null);
  const [novo, setNovo] = useState(false);
  const [novoNome, setNovoNome] = useState("");
  const [novoTelefone, setNovoTelefone] = useState("");
  const [servicoId, setServicoId] = useState(servicos[0]?.id ?? "");
  const [maisOpcoes, setMaisOpcoes] = useState(false);
  const [forma, setForma] = useState<(typeof FORMAS)[number]["id"] | null>(null);
  const [observacao, setObservacao] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [buscando, startBusca] = useTransition();
  const [enviando, startEnvio] = useTransition();

  useEffect(() => {
    buscaRef.current?.focus();
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const buscaAtiva = !cliente && !novo && busca.trim().length >= 2;

  useEffect(() => {
    if (!buscaAtiva) return;
    const t = setTimeout(() => {
      startBusca(async () => setSugestoes(await buscarClientes(tenantSlug, busca)));
    }, 200);
    return () => clearTimeout(t);
  }, [busca, buscaAtiva, tenantSlug]);

  function abrirNovo() {
    setNovo(true);
    setNovoNome(busca.trim());
  }

  const pronto =
    Boolean(servicoId) &&
    (cliente !== null ||
      (novo && novoNome.trim().length >= 2 && novoTelefone.replace(/\D/g, "").length >= 8));

  function registrar() {
    if (!pronto || enviando) return;
    setErro(null);
    startEnvio(async () => {
      const r = await registrarAtendimentoRapido(tenantSlug, {
        clienteId: cliente?.id,
        clienteNome: novo ? novoNome : undefined,
        clienteTelefone: novo ? novoTelefone : undefined,
        servicoId,
        formaPagamento: forma ?? undefined,
        observacao: observacao || undefined,
        ontem,
      });
      if (!r.success) {
        setErro(
          r.fieldErrors?.clienteNome ??
            r.fieldErrors?.clienteTelefone ??
            r.fieldErrors?.servicoId ??
            r.message,
        );
        return;
      }
      onRegistrado(r);
    });
  }

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-black/45 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={tituloId}
        className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-concreto/10 bg-surface p-6 shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <h2 id={tituloId} className="font-display text-xl font-bold text-concreto">
            {ontem ? "Atendimento de ontem" : "Registrar atendimento"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="-m-2 rounded-lg p-2 text-aco hover:bg-concreto/5 hover:text-concreto"
          >
            <X className="size-5" />
          </button>
        </div>

        <form
          className="space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            registrar();
          }}
        >
          {/* 1. Cliente */}
          <div>
            <label htmlFor="rr-cliente" className="mb-1.5 block text-sm font-semibold text-concreto">
              Cliente
            </label>
            {cliente ? (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-accent/40 bg-accent/10 px-4 py-3">
                <span className="truncate font-medium text-concreto">{cliente.nome}</span>
                <button
                  type="button"
                  className="shrink-0 text-sm text-aco underline-offset-2 hover:underline"
                  onClick={() => {
                    setCliente(null);
                    setBusca("");
                    requestAnimationFrame(() => buscaRef.current?.focus());
                  }}
                >
                  Trocar
                </button>
              </div>
            ) : novo ? (
              <div className="space-y-2">
                <input
                  id="rr-cliente"
                  className={INPUT}
                  placeholder="Nome"
                  autoComplete="off"
                  value={novoNome}
                  onChange={(e) => setNovoNome(e.target.value)}
                  autoFocus
                />
                <input
                  className={INPUT}
                  placeholder="Telefone (WhatsApp)"
                  inputMode="tel"
                  autoComplete="off"
                  value={novoTelefone}
                  onChange={(e) => setNovoTelefone(e.target.value)}
                />
                <button
                  type="button"
                  className="text-sm text-aco underline-offset-2 hover:underline"
                  onClick={() => setNovo(false)}
                >
                  Buscar cliente existente
                </button>
              </div>
            ) : (
              <div className="relative">
                <input
                  ref={buscaRef}
                  id="rr-cliente"
                  className={INPUT}
                  placeholder="Digite o nome ou telefone"
                  autoComplete="off"
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                />
                {buscaAtiva ? (
                  <div className="mt-1.5 overflow-hidden rounded-xl border border-concreto/10">
                    {sugestoes.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setCliente(c)}
                        className="block w-full px-4 py-2.5 text-left text-sm hover:bg-concreto/[0.04]"
                      >
                        <span className="font-medium text-concreto">{c.nome}</span>
                        <span className="ml-2 text-aco">{c.telefone}</span>
                      </button>
                    ))}
                    {buscando && sugestoes.length === 0 ? (
                      <p className="px-4 py-2.5 text-sm text-aco">Buscando…</p>
                    ) : null}
                    <button
                      type="button"
                      onClick={abrirNovo}
                      className="flex w-full items-center gap-2 border-t border-concreto/10 px-4 py-2.5 text-left text-sm font-medium text-accent hover:bg-accent/5"
                    >
                      <UserPlus className="size-4" aria-hidden />
                      Criar novo: {busca.trim()}
                    </button>
                  </div>
                ) : null}
              </div>
            )}
          </div>

          {/* 2. Serviço */}
          <fieldset>
            <legend className="mb-1.5 text-sm font-semibold text-concreto">Serviço</legend>
            {servicos.length === 0 ? (
              <p className="text-sm text-aco">Cadastre um serviço no Catálogo primeiro.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {servicos.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    aria-pressed={servicoId === s.id}
                    onClick={() => setServicoId(s.id)}
                    className={cn(
                      "rounded-xl border px-4 py-2.5 text-sm font-medium transition-colors",
                      servicoId === s.id
                        ? "border-accent bg-accent/10 text-concreto"
                        : "border-concreto/15 text-aco hover:border-concreto/30 hover:text-concreto",
                    )}
                  >
                    {s.nome} <span className="tabular-nums">· {precoCurto(s.preco)}</span>
                  </button>
                ))}
              </div>
            )}
          </fieldset>

          {/* Opcionais */}
          <div>
            <button
              type="button"
              aria-expanded={maisOpcoes}
              onClick={() => setMaisOpcoes((v) => !v)}
              className="flex items-center gap-1 text-sm text-aco hover:text-concreto"
            >
              Pagamento e observação (opcional)
              <ChevronDown
                className={cn("size-4 transition-transform", maisOpcoes && "rotate-180")}
                aria-hidden
              />
            </button>
            {maisOpcoes ? (
              <div className="mt-3 space-y-3">
                <div className="flex flex-wrap gap-2">
                  {FORMAS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      aria-pressed={forma === f.id}
                      onClick={() => setForma(forma === f.id ? null : f.id)}
                      className={cn(
                        "rounded-lg border px-3 py-1.5 text-sm",
                        forma === f.id
                          ? "border-accent bg-accent/10 text-concreto"
                          : "border-concreto/15 text-aco",
                      )}
                    >
                      {f.rotulo}
                    </button>
                  ))}
                </div>
                <textarea
                  className={cn(INPUT, "min-h-20 text-sm")}
                  placeholder="Observação"
                  maxLength={300}
                  value={observacao}
                  onChange={(e) => setObservacao(e.target.value)}
                />
              </div>
            ) : null}
          </div>

          {erro ? (
            <p role="alert" className="text-sm font-medium text-error">
              {erro}
            </p>
          ) : null}

          <Button
            type="submit"
            size="lg"
            disabled={!pronto || enviando}
            className="h-14 w-full text-lg"
          >
            {enviando ? "Registrando…" : "Registrar"}
          </Button>
        </form>
      </div>
    </div>
  );
}
