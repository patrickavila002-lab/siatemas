"use client";

import type {
  PlanoItem,
  ServicoDisponivelItem,
} from "@/components/tenant/planos/types";
import styles from "@/components/tenant/planos/planos.module.css";
import { planosApiUrl } from "@/lib/planos-api";
import { cn } from "@/lib/cn";
import { Search, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import { buscarClientes } from "@/actions/tenant/agenda";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

const DURACAO_ATALHOS = [7, 15, 30, 90, 180, 365];

type PlanoFormProps = {
  tenantSlug: string;
  plano?: PlanoItem | null;
  servicos: ServicoDisponivelItem[];
  cancelHref: string;
};

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <div className={cn(styles.sectionDivider, "pt-2")}>
      <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
        {children}
      </p>
    </div>
  );
}

export function PlanoForm({
  tenantSlug,
  plano,
  servicos,
  cancelHref,
}: PlanoFormProps) {
  const isEdit = Boolean(plano);
  const router = useRouter();
  const [salvando, setSalvando] = useState(false);
  const [criado, setCriado] = useState<{ id: string; nome: string } | null>(null);
  const [nome, setNome] = useState(plano?.nome ?? "");
  const [descricao, setDescricao] = useState(plano?.descricao ?? "");
  const [preco, setPreco] = useState(plano ? String(plano.preco) : "");
  const [duracaoDias, setDuracaoDias] = useState(
    plano ? String(plano.duracaoDias) : "30",
  );
  const [ilimitado, setIlimitado] = useState(
    plano ? plano.limiteUsos == null : true,
  );
  const [limiteUsos, setLimiteUsos] = useState(
    plano?.limiteUsos != null ? String(plano.limiteUsos) : "10",
  );
  const [servicoIds, setServicoIds] = useState<string[]>(
    plano?.servicos.map((s) => s.id) ?? [],
  );
  const [buscaServico, setBuscaServico] = useState("");

  const servicosFiltrados = useMemo(() => {
    const q = buscaServico.trim().toLowerCase();
    if (!q) return servicos;
    return servicos.filter((s) => s.nome.toLowerCase().includes(q));
  }, [servicos, buscaServico]);

  const selecionados = useMemo(
    () => servicos.filter((s) => servicoIds.includes(s.id)),
    [servicos, servicoIds],
  );

  function toggleServico(id: string) {
    setServicoIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!nome.trim()) {
      toast.error("Nome é obrigatório.");
      return;
    }
    if (servicoIds.length === 0) {
      toast.error("Selecione ao menos um serviço.");
      return;
    }

    setSalvando(true);
    try {
      const body = {
        nome: nome.trim(),
        descricao: descricao.trim() || null,
        preco: Number(preco),
        duracaoDias: Number(duracaoDias),
        ilimitado,
        limiteUsos: ilimitado ? null : Number(limiteUsos),
        servicoIds,
      };

      const url = isEdit
        ? planosApiUrl(tenantSlug, `/${plano!.id}`)
        : planosApiUrl(tenantSlug);

      const res = await fetch(url, {
        method: isEdit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Erro ao salvar.");
      toast.success(isEdit ? "Pacote atualizado." : "Pacote criado.");
      if (!isEdit && data.plano?.id) {
        // Logo depois de criar: "Vincular um cliente agora?" sem sair da tela.
        setCriado({ id: data.plano.id, nome: data.plano.nome ?? nome.trim() });
        return;
      }
      router.push(cancelHref);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao salvar.");
    } finally {
      setSalvando(false);
    }
  }

  if (criado) {
    return (
      <VincularDepoisDeCriar
        tenantSlug={tenantSlug}
        plano={criado}
        onFim={() => {
          router.push(cancelHref);
          router.refresh();
        }}
      />
    );
  }

  return (
    <form onSubmit={handleSubmit} className={cn(styles.wrapper, "space-y-6")}>
      <section className="rounded-xl border border-border bg-surface p-5">
        <div className="space-y-2">
          <SectionTitle>Informações básicas</SectionTitle>
          <div className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium">Nome</label>
              <input
                className={styles.input}
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                required
                placeholder="Ex: Pacote mensal"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">Descrição</label>
              <textarea
                className={cn(styles.input, "min-h-[80px] resize-y")}
                value={descricao}
                onChange={(e) => setDescricao(e.target.value)}
                placeholder="Opcional"
              />
            </div>
          </div>

          <SectionTitle>Precificação e duração</SectionTitle>
          <div className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium">Preço (R$)</label>
              <input
                className={styles.input}
                type="number"
                step="0.01"
                min="0"
                value={preco}
                onChange={(e) => setPreco(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">Duração em dias</label>
              <div className="mb-2 flex flex-wrap gap-2">
                {DURACAO_ATALHOS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDuracaoDias(String(d))}
                    className={cn(
                      "rounded-lg border px-3 py-1.5 text-xs font-medium transition",
                      duracaoDias === String(d)
                        ? styles.tabActive
                        : styles.tabInactive,
                    )}
                  >
                    {d} dias
                  </button>
                ))}
              </div>
              <input
                className={styles.input}
                type="number"
                min="1"
                value={duracaoDias}
                onChange={(e) => setDuracaoDias(e.target.value)}
                required
              />
            </div>
          </div>

          <SectionTitle>Limite de usos</SectionTitle>
          <div className="space-y-4">
            <label className="flex cursor-pointer items-center gap-3">
              <input
                type="checkbox"
                checked={ilimitado}
                onChange={(e) => setIlimitado(e.target.checked)}
                className="h-4 w-4 rounded border-[var(--border)]"
              />
              <span className="text-sm font-medium">Ilimitado</span>
            </label>
            {!ilimitado ? (
              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  Limite de usos
                </label>
                <input
                  className={styles.input}
                  type="number"
                  min="1"
                  value={limiteUsos}
                  onChange={(e) => setLimiteUsos(e.target.value)}
                  required
                />
              </div>
            ) : null}
          </div>

          <SectionTitle>Serviços inclusos</SectionTitle>
          <div className="space-y-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted-foreground)]" />
              <input
                className={cn(styles.input, styles.inputWithIcon)}
                value={buscaServico}
                onChange={(e) => setBuscaServico(e.target.value)}
                placeholder="Buscar serviços..."
              />
            </div>
            {selecionados.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {selecionados.map((s) => (
                  <span
                    key={s.id}
                    className="inline-flex items-center gap-1 rounded-full bg-[color-mix(in_srgb,var(--primary)_12%,var(--card))] px-2.5 py-1 text-xs font-medium text-[var(--primary)]"
                  >
                    {s.nome}
                    <button
                      type="button"
                      onClick={() => toggleServico(s.id)}
                      className="hover:opacity-70"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            ) : null}
            <div className="max-h-48 space-y-1 overflow-y-auto rounded-xl border border-[var(--border)] p-2">
              {servicosFiltrados.length === 0 ? (
                <p className="py-4 text-center text-sm text-[var(--muted-foreground)]">
                  Nenhum serviço encontrado.
                </p>
              ) : (
                servicosFiltrados.map((s) => (
                  <label
                    key={s.id}
                    className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2 hover:bg-[color-mix(in_srgb,var(--foreground)_4%,var(--card))]"
                  >
                    <input
                      type="checkbox"
                      checked={servicoIds.includes(s.id)}
                      onChange={() => toggleServico(s.id)}
                      className="h-4 w-4 rounded border-[var(--border)]"
                    />
                    <span className="text-sm">{s.nome}</span>
                  </label>
                ))
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-6">
            <Button type="submit" disabled={salvando}>
              {salvando ? "Salvando..." : isEdit ? "Salvar pacote" : "Criar pacote"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => router.push(cancelHref)}
            >
              Cancelar
            </Button>
          </div>
        </div>
      </section>
    </form>
  );
}

/** Depois de criar o plano: buscar um cliente e vincular ali mesmo. */
function VincularDepoisDeCriar({
  tenantSlug,
  plano,
  onFim,
}: {
  tenantSlug: string;
  plano: { id: string; nome: string };
  onFim: () => void;
}) {
  const [busca, setBusca] = useState("");
  const [lista, setLista] = useState<Array<{ id: string; nome: string; telefone: string }>>([]);
  const [, startBusca] = useTransition();
  const [vinculando, setVinculando] = useState<string | null>(null);

  useEffect(() => {
    if (busca.trim().length < 2) {
      setLista([]);
      return;
    }
    const t = setTimeout(() => {
      startBusca(async () => setLista(await buscarClientes(tenantSlug, busca)));
    }, 250);
    return () => clearTimeout(t);
  }, [busca, tenantSlug]);

  async function vincular(cliente: { id: string; nome: string }) {
    setVinculando(cliente.id);
    try {
      const res = await fetch(
        `/api/tenant/planos/assinaturas?tenant=${encodeURIComponent(tenantSlug)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ planoId: plano.id, clienteId: cliente.id }),
        },
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Não foi possível vincular.");
      toast.success(`${cliente.nome} entrou no ${plano.nome}.`);
      onFim();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Não foi possível vincular.");
    } finally {
      setVinculando(null);
    }
  }

  return (
    <section className="space-y-4 rounded-xl border border-border bg-surface p-5" aria-label="Vincular cliente">
      <div>
        <h2 className="text-lg font-bold text-foreground">Vincular um cliente agora?</h2>
        <p className="mt-1 text-sm text-aco">
          {plano.nome} está criado. Busque quem vai entrar nele.
        </p>
      </div>
      <input
        autoFocus
        value={busca}
        onChange={(e) => setBusca(e.target.value)}
        placeholder="Nome ou telefone do cliente"
        aria-label="Buscar cliente"
        className="w-full rounded-xl border border-concreto/12 bg-surface px-3 py-2.5 text-base outline-none focus:border-accent/50"
      />
      {lista.length > 0 ? (
        <ul className="overflow-hidden rounded-xl border border-concreto/10">
          {lista.map((c) => (
            <li key={c.id} className="border-t border-concreto/10 first:border-t-0">
              <button
                type="button"
                disabled={vinculando !== null}
                onClick={() => vincular(c)}
                className="flex w-full items-center justify-between px-3 py-2.5 text-left text-sm hover:bg-concreto/[0.04]"
              >
                <span>
                  {c.nome} <span className="text-aco">{c.telefone}</span>
                </span>
                <span className="font-semibold text-accent">
                  {vinculando === c.id ? "Vinculando…" : "Vincular"}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <Button type="button" variant="secondary" onClick={onFim}>
        Agora não
      </Button>
    </section>
  );
}
