"use client";

import { arquivarMeta, criarMeta, editarMeta } from "@/actions/tenant/metas";
import { Button } from "@/components/ui/button";
import { dispararConfeteUmaVez } from "@/lib/checkout-confete";
import { cn } from "@/lib/cn";
import {
  FONTES_META,
  modelosDeMeta,
  type FonteMeta,
  type RegraMeta,
  type TipoMeta,
} from "@/lib/metas-modelos";
import { X } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useId,
  useMemo,
  useState,
  useSyncExternalStore,
  useTransition,
} from "react";
import { createPortal } from "react-dom";

/** Peças das metas "caixinha": modal de criar, barra, celebração. */

const inteiro = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });
export const reaisInteiros = (v: number) => `R$ ${inteiro.format(Math.round(v))}`;

export function textoPrevisao(dias: number | null): string | null {
  if (dias === null) return null;
  if (dias <= 0) return "Meta batida!";
  if (dias === 1) return "No seu ritmo, falta 1 dia";
  return `No seu ritmo, faltam ${dias} dias`;
}

function lerValor(texto: string): number {
  const limpo = texto.replace(/[^\d,]/g, "").replace(",", ".");
  const n = Number(limpo);
  return Number.isFinite(n) ? n : 0;
}

type ServicoMeta = { id: string; nome: string };
type RegraForm = { fonte: FonteMeta; tipo: "PERCENTUAL" | "FIXO"; valorTexto: string; servicoId: string };

const REGRA_PADRAO: RegraForm = { fonte: "LUCRO", tipo: "PERCENTUAL", valorTexto: "10", servicoId: "" };

export function MetaCriarModal({
  tenantSlug,
  ritmoDiario,
  meta,
  onClose,
  nicho = null,
  subSegmento = null,
  servicos = [],
}: {
  tenantSlug: string;
  /** Receita média por dia — pra estimar em quantos dias bate a meta. */
  ritmoDiario: number;
  /** Presente = editar essa meta (campos já preenchidos). */
  meta?: {
    id: string;
    nome: string;
    valorTotal: number;
    tipo?: TipoMeta;
    regras?: RegraMeta[];
  };
  onClose: () => void;
  /** Modelos sugeridos do nicho (Cadeira nova, Banheira nova…). */
  nicho?: string | null;
  subSegmento?: string | null;
  /** Pra regra "um serviço específico". */
  servicos?: ServicoMeta[];
}) {
  const router = useRouter();
  const tituloId = useId();
  const modelos = useMemo(() => modelosDeMeta(nicho, subSegmento), [nicho, subSegmento]);
  // Nenhum formulário abre vazio: nova meta já vem com o 1º modelo do nicho.
  const inicial = meta ? null : modelos[0];
  const [modelo, setModelo] = useState<string | null>(inicial?.id ?? null);
  const [tipo, setTipo] = useState<TipoMeta>(meta?.tipo ?? "CAIXINHA");
  const [nome, setNome] = useState(meta?.nome ?? inicial?.nome ?? "");
  const [valorTexto, setValorTexto] = useState(
    meta ? String(meta.valorTotal).replace(".", ",") : inicial ? String(inicial.valor) : "",
  );
  const [regras, setRegras] = useState<RegraForm[]>(
    meta?.regras?.length
      ? meta.regras.map((r) => ({ fonte: r.fonte, tipo: r.tipo, valorTexto: String(r.valor).replace(".", ","), servicoId: r.servicoId ?? "" }))
      : [REGRA_PADRAO],
  );
  const [clientesTipo, setClientesTipo] = useState<"NOVOS" | "ASSINANTES">("NOVOS");
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, start] = useTransition();
  const valor = lerValor(valorTexto);
  const dias = tipo !== "CLIENTES" && valor > 0 && ritmoDiario > 0 ? Math.ceil(valor / ritmoDiario) : null;

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  function escolherTipo(t: TipoMeta) {
    setTipo(t);
    if (meta) return;
    // Cada tipo já abre com um valor que faz sentido.
    if (t === "FATURAMENTO") {
      const mensal = ritmoDiario > 0 ? Math.round((ritmoDiario * 30 * 1.1) / 100) * 100 : 5000;
      setNome(`Faturar ${reaisInteiros(mensal)} no mês`);
      setValorTexto(String(mensal));
      setModelo(null);
    } else if (t === "CLIENTES") {
      setNome("10 clientes novos no mês");
      setValorTexto("10");
      setModelo(null);
    } else if (inicial) {
      setNome(inicial.nome);
      setValorTexto(String(inicial.valor));
      setModelo(inicial.id);
    }
  }

  function mudarRegra(i: number, campo: Partial<RegraForm>) {
    setRegras((a) => a.map((r, j) => (j === i ? { ...r, ...campo } : r)));
  }

  function enviar() {
    setErro(null);
    start(async () => {
      const entrada = {
        nome,
        valorTotal: valor,
        tipo,
        modelo,
        clientesTipo: tipo === "CLIENTES" ? clientesTipo : null,
        regras:
          tipo === "CAIXINHA"
            ? regras
                .map((r) => ({
                  fonte: r.fonte,
                  tipo: r.fonte === "SEMANAL" ? ("FIXO" as const) : r.tipo,
                  valor: lerValor(r.valorTexto),
                  servicoId: r.fonte === "SERVICO" ? r.servicoId || null : null,
                }))
                .filter((r) => r.valor > 0 && (r.fonte !== "SERVICO" || r.servicoId))
            : [],
      };
      const r = meta
        ? await editarMeta(tenantSlug, meta.id, entrada)
        : await criarMeta(tenantSlug, entrada);
      if (!r.success) {
        setErro(r.fieldErrors?.nome ?? r.fieldErrors?.valorTotal ?? r.message);
        return;
      }
      router.refresh();
      onClose();
    });
  }

  const input =
    "w-full rounded-xl border border-concreto/15 bg-surface px-4 py-3 text-base text-foreground placeholder:text-aco/70 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25";
  const chip = (ativo: boolean) =>
    cn(
      "rounded-xl border px-3 py-2 text-sm font-semibold transition-colors",
      ativo ? "border-accent bg-accent/15 text-foreground ring-1 ring-accent/30" : "border-concreto/15 text-foreground",
    );
  const fontes = FONTES_META.filter((f) => f.id !== "SERVICO" || servicos.length > 0);

  // Portal: no Dashboard o modal nasce dentro de painéis e a barra fixa do
  // celular (no body) ficaria por cima do botão.
  if (typeof document === "undefined") return null;
  return createPortal(
    <div
      className="fixed inset-0 z-[200] flex items-end justify-center bg-black/45 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={tituloId}
        data-meta-form
        className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-concreto/10 bg-surface p-6 shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <h2 id={tituloId} className="font-display text-xl font-bold text-foreground">
            {meta ? "Editar meta" : "Nova meta"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="-m-2 rounded-lg p-2 text-aco hover:bg-concreto/5 hover:text-foreground"
          >
            <X className="size-5" />
          </button>
        </div>
        <form
          className="space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            enviar();
          }}
        >
          <div className="grid grid-cols-3 gap-2" role="group" aria-label="Tipo de meta">
            {(
              [
                ["CAIXINHA", "Juntar dinheiro"],
                ["FATURAMENTO", "Faturar no mês"],
                ["CLIENTES", "Clientes"],
              ] as const
            ).map(([id, rotulo]) => (
              <button key={id} type="button" aria-pressed={tipo === id} onClick={() => escolherTipo(id)} className={chip(tipo === id)}>
                {rotulo}
              </button>
            ))}
          </div>

          {tipo === "CAIXINHA" && !meta ? (
            <div className="flex flex-wrap gap-2" role="group" aria-label="Modelos">
              {modelos.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  data-modelo-meta
                  aria-pressed={modelo === m.id}
                  onClick={() => {
                    setModelo(m.id);
                    setNome(m.nome);
                    setValorTexto(String(m.valor));
                  }}
                  className={chip(modelo === m.id)}
                >
                  {m.nome}
                </button>
              ))}
            </div>
          ) : null}

          {tipo === "CLIENTES" ? (
            <div className="grid grid-cols-2 gap-2" role="group" aria-label="Que clientes">
              <button type="button" aria-pressed={clientesTipo === "NOVOS"} onClick={() => setClientesTipo("NOVOS")} className={chip(clientesTipo === "NOVOS")}>
                Novos no mês
              </button>
              <button type="button" aria-pressed={clientesTipo === "ASSINANTES"} onClick={() => setClientesTipo("ASSINANTES")} className={chip(clientesTipo === "ASSINANTES")}>
                Assinantes do clube
              </button>
            </div>
          ) : null}

          <div>
            <label htmlFor="meta-nome" className="mb-1.5 block text-sm font-semibold text-foreground">
              {tipo === "CAIXINHA" ? "Pra que é essa meta?" : "Nome da meta"}
            </label>
            <input
              id="meta-nome"
              className={input}
              placeholder="Ex: cadeira nova, máquina de corte, reforma"
              maxLength={60}
              value={nome}
              onChange={(e) => {
                setNome(e.target.value);
                setModelo(null);
              }}
            />
          </div>
          <div>
            <label htmlFor="meta-valor" className="mb-1.5 block text-sm font-semibold text-foreground">
              {tipo === "CAIXINHA" ? "Quanto custa?" : tipo === "FATURAMENTO" ? "Quanto faturar no mês?" : "Quantos clientes?"}
            </label>
            <div className="relative">
              {tipo !== "CLIENTES" ? (
                <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-aco">R$</span>
              ) : null}
              <input
                id="meta-valor"
                className={cn(input, tipo !== "CLIENTES" && "pl-11", "tabular-nums")}
                inputMode="decimal"
                placeholder="2.500"
                value={valorTexto}
                onChange={(e) => setValorTexto(e.target.value)}
              />
            </div>
          </div>

          {tipo === "CAIXINHA" ? (
            <fieldset className="space-y-2">
              <legend className="mb-1 text-sm font-semibold text-foreground">De onde sai o dinheiro?</legend>
              {regras.map((r, i) => (
                <div key={i} className="space-y-2 rounded-xl border border-concreto/10 p-3">
                  <select
                    aria-label="De onde sai"
                    value={r.fonte}
                    onChange={(e) => mudarRegra(i, { fonte: e.target.value as FonteMeta, tipo: e.target.value === "SEMANAL" ? "FIXO" : r.tipo })}
                    className={cn(input, "py-2")}
                  >
                    {fontes.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.rotulo}
                      </option>
                    ))}
                  </select>
                  {r.fonte === "SERVICO" ? (
                    <select aria-label="Qual serviço" value={r.servicoId} onChange={(e) => mudarRegra(i, { servicoId: e.target.value })} className={cn(input, "py-2")}>
                      <option value="">Escolha o serviço</option>
                      {servicos.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.nome}
                        </option>
                      ))}
                    </select>
                  ) : null}
                  <div className="flex items-center gap-2">
                    {r.fonte !== "SEMANAL" ? (
                      <div className="flex rounded-xl border border-concreto/15 p-0.5" role="group" aria-label="Regra">
                        {(["PERCENTUAL", "FIXO"] as const).map((t) => (
                          <button
                            key={t}
                            type="button"
                            aria-pressed={r.tipo === t}
                            onClick={() => mudarRegra(i, { tipo: t })}
                            className={cn("rounded-lg px-3 py-1.5 text-sm font-semibold", r.tipo === t ? "bg-accent/15" : "")}
                          >
                            {t === "PERCENTUAL" ? "%" : "R$"}
                          </button>
                        ))}
                      </div>
                    ) : null}
                    <input
                      aria-label="Quanto"
                      inputMode="decimal"
                      value={r.valorTexto}
                      onChange={(e) => mudarRegra(i, { valorTexto: e.target.value })}
                      className={cn(input, "w-24 py-2 text-right tabular-nums")}
                    />
                    <span className="min-w-0 flex-1 text-sm text-aco">
                      {r.tipo === "PERCENTUAL" && r.fonte !== "SEMANAL"
                        ? "% do que entrar"
                        : FONTES_META.find((f) => f.id === r.fonte)?.fixo}
                    </span>
                    {regras.length > 1 ? (
                      <button type="button" aria-label="Tirar regra" onClick={() => setRegras((a) => a.filter((_, j) => j !== i))} className="text-aco hover:text-error">
                        <X className="size-4" />
                      </button>
                    ) : null}
                  </div>
                </div>
              ))}
              <button
                type="button"
                onClick={() => setRegras((a) => [...a, { fonte: "PRODUTOS", tipo: "PERCENTUAL", valorTexto: "10", servicoId: "" }])}
                className="text-sm font-semibold text-accent"
              >
                + Outra regra
              </button>
              <p className="text-xs text-aco">
                Toda semana o Vellum IA calcula quanto separar e você marca “Separei”. O dinheiro fica com você: aqui é só o controle.
              </p>
            </fieldset>
          ) : null}

          {erro ? (
            <p role="alert" className="text-sm font-medium text-error">
              {erro}
            </p>
          ) : null}
          <Button
            type="submit"
            size="lg"
            className="h-14 w-full text-lg"
            disabled={pendente || nome.trim().length < 2 || valor <= 0}
          >
            {pendente ? (meta ? "Salvando…" : "Criando…") : meta ? "Salvar" : "Criar meta"}
          </Button>
          {dias !== null && !meta && tipo === "FATURAMENTO" ? (
            <p className="text-center text-sm text-aco" aria-live="polite">
              No seu ritmo atual você fatura isso em{" "}
              <strong className="text-foreground">
                {dias} {dias === 1 ? "dia" : "dias"}
              </strong>
              .
            </p>
          ) : null}
        </form>
      </div>
    </div>,
    document.body,
  );
}

/**
 * Barra de progresso das metas (estilo "caixinha" de banco): trilho grosso,
 * gradiente coral. `comPercentual` mostra a % dentro da barra quando cabe
 * (> 15%) e ao lado quando não cabe.
 */
export function MetaBarra({
  percentual,
  className,
  comPercentual = false,
}: {
  percentual: number;
  /** Altura e arredondamento (ex.: "h-4 rounded-lg"). */
  className?: string;
  comPercentual?: boolean;
}) {
  const p = Math.max(0, Math.min(100, percentual));
  const rotulo = `${Math.floor(p)}%`;
  const dentro = comPercentual && p > 15;
  const barra = (
    <div
      className={cn("plataforma-meta-trilho h-2.5 w-full rounded-full", className)}
      role="progressbar"
      aria-valuenow={Math.round(p)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={`${rotulo} da meta`}
    >
      <div
        className="plataforma-meta-preenchimento"
        style={{ width: `${p}%`, minWidth: p > 0 ? 14 : 0 }}
      />
      {dentro ? (
        <span
          className="absolute inset-y-0 flex items-center text-[11px] font-bold tabular-nums text-white"
          style={{ right: `calc(${100 - p}% + 8px)` }}
          aria-hidden
        >
          {rotulo}
        </span>
      ) : null}
    </div>
  );
  if (!comPercentual || dentro) return barra;
  return (
    <div className="flex w-full items-center gap-2">
      <div className="min-w-0 flex-1">{barra}</div>
      <span className="shrink-0 text-xs font-bold tabular-nums text-ember" aria-hidden>
        {rotulo}
      </span>
    </div>
  );
}

const CHAVE_CELEBRADA = (metaId: string) => `plataforma-meta-celebrada-${metaId}`;

/** Já mostrou a celebração dessa meta neste navegador? */
export function metaJaCelebrada(metaId: string): boolean {
  try {
    return localStorage.getItem(CHAVE_CELEBRADA(metaId)) === "1";
  } catch {
    return false;
  }
}

const semAssinatura = () => () => {};

/**
 * Meta batida que ainda não foi celebrada neste navegador (ex.: a receita
 * entrou pelo Financeiro). Lido uma vez por meta, depois da hidratação.
 */
export function useCelebracaoPendente(
  meta: { id: string; nome: string; criadaEm: string; conquistadaEm: string | null } | null,
): { metaId: string; nome: string; dias: number } | null {
  const hidratado = useSyncExternalStore(semAssinatura, () => true, () => false);
  const id = meta?.id;
  const conquistadaEm = meta?.conquistadaEm;
  const nome = meta?.nome;
  const criadaEm = meta?.criadaEm;
  return useMemo(() => {
    if (!hidratado || !id || !conquistadaEm || !nome || !criadaEm) return null;
    if (metaJaCelebrada(id)) return null;
    const dias = Math.max(
      1,
      Math.ceil((Date.parse(conquistadaEm) - Date.parse(criadaEm)) / 86_400_000),
    );
    return { metaId: id, nome, dias };
  }, [hidratado, id, conquistadaEm, nome, criadaEm]);
}

export function MetaCelebracao({
  tenantSlug,
  metaId,
  nome,
  dias,
  onCriarProxima,
  onClose,
}: {
  tenantSlug: string;
  metaId: string;
  nome: string;
  dias: number;
  onCriarProxima: () => void;
  onClose: () => void;
}) {
  const router = useRouter();
  const tituloId = useId();
  const [pendente, start] = useTransition();

  useEffect(() => {
    try {
      localStorage.setItem(CHAVE_CELEBRADA(metaId), "1");
    } catch {}
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      dispararConfeteUmaVez({ duracaoMs: 3000, particulas: 140 });
    }
  }, [metaId]);

  function proxima() {
    start(async () => {
      await arquivarMeta(tenantSlug, metaId);
      router.refresh();
      onCriarProxima();
    });
  }

  return (
    <div className="fixed inset-0 z-[75] flex items-center justify-center bg-black/55 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={tituloId}
        className="w-full max-w-sm rounded-3xl border border-concreto/10 bg-surface p-8 text-center shadow-2xl"
      >
        <p className="text-5xl" aria-hidden>
          🏆
        </p>
        <h2 id={tituloId} className="mt-4 font-display text-2xl font-bold text-foreground">
          Você conquistou {nome} em {dias} {dias === 1 ? "dia" : "dias"}!
        </h2>
        <p className="mt-2 text-aco">Cada atendimento registrado te trouxe até aqui.</p>
        <Button
          size="lg"
          className="mt-6 h-14 w-full text-lg"
          onClick={proxima}
          disabled={pendente}
        >
          Criar próxima meta
        </Button>
        <button
          type="button"
          onClick={onClose}
          className="mt-3 text-sm text-aco hover:text-foreground"
        >
          Agora não
        </button>
      </div>
    </div>
  );
}
