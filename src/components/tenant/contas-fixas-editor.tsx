"use client";

import {
  carregarContasFixas,
  informarValorConta,
  salvarContasFixas,
} from "@/actions/tenant/contas-fixas";
import { FolhaCurta } from "@/components/tenant/agendamento-acoes";
import { cn } from "@/lib/cn";
import type { ContaFixaLinha, ContaVariavelPendente } from "@/lib/contas-fixas";
import { formatarMoeda } from "@/lib/format";
import { Plus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";

type Linha = ContaFixaLinha & { valorTexto: string; remover?: boolean };

const campo =
  "w-full rounded-xl border border-concreto/12 bg-surface px-3 py-2 text-base text-foreground outline-none focus:border-accent/50";

function paraLinha(c: ContaFixaLinha): Linha {
  return { ...c, valorTexto: c.valor ? String(c.valor).replace(".", ",") : "" };
}

/**
 * "Quanto custa manter o negócio aberto?": as contas do nicho já listadas,
 * o dono só digita o valor (ou tira a que não tem). Cadastra uma vez, volta
 * todo mês.
 */
export function ContasFixasEditor({ tenantSlug, onSalvo }: { tenantSlug: string; onSalvo?: () => void }) {
  const router = useRouter();
  const [linhas, setLinhas] = useState<Linha[] | null>(null);
  const [pendente, start] = useTransition();

  useEffect(() => {
    let cancelado = false;
    void carregarContasFixas(tenantSlug).then((l) => {
      if (!cancelado) setLinhas(l.map(paraLinha));
    });
    return () => {
      cancelado = true;
    };
  }, [tenantSlug]);

  if (!linhas) return <p className="text-sm text-aco">Carregando contas…</p>;

  const visiveis = linhas.filter((l) => !l.remover);
  const total = visiveis.reduce((a, l) => a + (Number(l.valorTexto.replace(",", ".")) || 0), 0);

  function mudar(i: number, campo: Partial<Linha>) {
    setLinhas((a) => a!.map((l, j) => (j === i ? { ...l, ...campo } : l)));
  }

  function salvar() {
    start(async () => {
      const r = await salvarContasFixas(
        tenantSlug,
        linhas!
          .filter((l) => l.nome.trim().length >= 2)
          .map((l) => ({
            id: l.id,
            nome: l.nome,
            valor: Number(l.valorTexto.replace(",", ".")) || 0,
            categoria: l.categoria,
            dia: l.dia,
            variavel: l.variavel,
            remover: l.remover ?? false,
          })),
      );
      if (!r.success) return void toast.error(r.message);
      toast.success(r.message);
      setLinhas(await carregarContasFixas(tenantSlug).then((l) => l.map(paraLinha)));
      router.refresh();
      onSalvo?.();
    });
  }

  return (
    <div className="space-y-3">
      <ul className="space-y-2">
        {linhas.map((l, i) =>
          l.remover ? null : (
            <li key={`${l.id ?? "s"}-${i}`} data-conta-fixa className="rounded-xl border border-concreto/10 p-3">
              <div className="flex items-center gap-2">
                {l.id || !l.sugerida ? (
                  <input
                    aria-label="Nome da conta"
                    value={l.nome}
                    onChange={(e) => mudar(i, { nome: e.target.value })}
                    className={cn(campo, "flex-1 font-semibold")}
                  />
                ) : (
                  <label htmlFor={`conta-${i}`} className="flex-1 font-semibold text-foreground">
                    {l.nome}
                  </label>
                )}
                <input
                  id={`conta-${i}`}
                  inputMode="decimal"
                  aria-label={`Valor de ${l.nome}`}
                  placeholder={l.variavel ? "R$ médio" : "R$"}
                  value={l.valorTexto}
                  onChange={(e) => mudar(i, { valorTexto: e.target.value })}
                  className={cn(campo, "w-28 text-right")}
                />
                <button
                  type="button"
                  aria-label={`Tirar ${l.nome}`}
                  onClick={() => mudar(i, { remover: true })}
                  className="flex size-9 shrink-0 items-center justify-center rounded-xl text-aco hover:text-error"
                >
                  <X className="size-4" />
                </button>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-aco">
                <label className="flex items-center gap-1.5">
                  vence dia
                  <input
                    inputMode="numeric"
                    aria-label={`Dia do vencimento de ${l.nome}`}
                    value={l.dia}
                    onChange={(e) => mudar(i, { dia: Math.min(31, Math.max(1, Number(e.target.value) || 1)) })}
                    className="w-12 rounded-lg border border-concreto/12 bg-surface px-2 py-1 text-center text-foreground"
                  />
                </label>
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={l.variavel}
                    onChange={(e) => mudar(i, { variavel: e.target.checked })}
                    className="size-4 accent-accent"
                  />
                  muda todo mês (pergunto o valor no vencimento)
                </label>
              </div>
            </li>
          ),
        )}
      </ul>
      <button
        type="button"
        onClick={() =>
          setLinhas((a) => [...a!, { id: null, nome: "", valor: null, categoria: "Outros", dia: 10, variavel: false, sugerida: false, valorTexto: "" }])
        }
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent"
      >
        <Plus className="size-4" aria-hidden />
        Outra conta
      </button>
      <div className="flex items-center justify-between gap-3 border-t border-border pt-3">
        <span className="text-sm text-aco">
          Por mês: <strong className="text-base tabular-nums text-foreground">{formatarMoeda(total)}</strong>
        </span>
        <button type="button" disabled={pendente} onClick={salvar} className="plataforma-btn-coral h-11 px-5">
          {pendente ? "Salvando…" : "Salvar contas"}
        </button>
      </div>
    </div>
  );
}

/** O editor numa folha por cima (Dashboard, Financeiro). */
export function ContasFixasFolha({ tenantSlug, onClose }: { tenantSlug: string; onClose: () => void }) {
  return (
    <FolhaCurta
      titulo="Contas fixas do mês"
      descricao="Quanto custa manter o negócio aberto? Digite o valor das que você tem e tire as que não tem."
      onClose={onClose}
      rotulo="contas-fixas"
      rodape={<p className="text-center text-xs text-aco">Cadastra uma vez: elas voltam todo mês no Financeiro.</p>}
    >
      <ContasFixasEditor tenantSlug={tenantSlug} onSalvo={onClose} />
    </FolhaCurta>
  );
}

/** "Conta de luz vence hoje — qual foi o valor? [R$] [Igual ao mês passado]" */
export function ContaVariavelAviso({ tenantSlug, contas }: { tenantSlug: string; contas: ContaVariavelPendente[] }) {
  const router = useRouter();
  const [valores, setValores] = useState<Record<string, string>>({});
  const [pendente, start] = useTransition();
  if (contas.length === 0) return null;

  function lancar(contaId: string, valor: number) {
    start(async () => {
      const r = await informarValorConta(tenantSlug, { contaId, valor });
      if (!r.success) return void toast.error(r.message);
      toast.success(r.message);
      router.refresh();
    });
  }

  return (
    <div className="space-y-2" data-conta-variavel>
      {contas.map((c) => (
        <div key={c.id} className="flex flex-col gap-2 rounded-xl border-l-4 border-amber-500 bg-amber-500/10 px-4 py-3 sm:flex-row sm:items-center">
          <p className="min-w-0 flex-1 text-sm text-foreground">
            <strong>
              {c.nome} {c.venceHoje ? "vence hoje" : `venceu dia ${c.dia}`}
            </strong>{" "}
            — qual foi o valor?
          </p>
          <div className="flex items-center gap-2">
            <input
              inputMode="decimal"
              aria-label={`Valor de ${c.nome} este mês`}
              placeholder="R$"
              value={valores[c.id] ?? ""}
              onChange={(e) => setValores((a) => ({ ...a, [c.id]: e.target.value }))}
              className="w-24 rounded-lg border border-concreto/15 bg-surface px-2 py-1.5 text-right"
            />
            <button
              type="button"
              disabled={pendente || !(Number((valores[c.id] ?? "").replace(",", ".")) > 0)}
              onClick={() => lancar(c.id, Number((valores[c.id] ?? "").replace(",", ".")))}
              className="plataforma-btn-coral h-9 px-3 text-sm"
            >
              Lançar
            </button>
            <button
              type="button"
              disabled={pendente}
              onClick={() => lancar(c.id, c.ultimoValor)}
              className="h-9 rounded-lg border border-concreto/15 px-3 text-sm font-semibold"
              title={formatarMoeda(c.ultimoValor)}
            >
              Igual ao mês passado
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
