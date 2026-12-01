"use client";

import { AssinaturaCard } from "@/components/tenant/planos/assinatura-card";
import { AssinaturaForm } from "@/components/tenant/planos/assinatura-form";
import { PlanoCard } from "@/components/tenant/planos/plano-card";
import { ProvedorChefes } from "@/components/chefes/chefe-ui";
import { EXEMPLO_CANDIDATOS, TratoNoPlano, TratoSemPlano, VitoriasClube } from "@/components/chefes/trato-clube";
import type { LeituraClube } from "@/lib/chefes/painel/trato-clube";
import type { AcessoChefes } from "@/lib/chefes/painel/tipos";
import styles from "@/components/tenant/planos/planos.module.css";
import type {
  AssinaturaItem,
  GatilhoAssinaturaFiltro,
  PlanoItem,
  PlanoUsoItem,
  PlanosResumo,
  PlanosTab,
} from "@/components/tenant/planos/types";
import { formatarDataHora, formatarMoeda } from "@/lib/format";
import { planosApiUrl } from "@/lib/planos-api";
import { cn } from "@/lib/cn";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { KpiFaixa } from "@/components/ui/kpi-faixa";
import { PageHeader } from "@/components/ui/page-header";
import { Panel, PanelRows } from "@/components/ui/panel";
import { RowMenu } from "@/components/ui/row-menu";
import { resolveTenantHref } from "@/lib/tenant-href";
import {
  Clock,
  CreditCard,
  Filter,
  History,
  Inbox,
  Plus,
  Search,
  UserPlus,
  Users,
} from "lucide-react";
import { plural } from "@/lib/plural";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

const POLL_INTERVAL_MS = 30_000;

const TABS: Array<{ id: PlanosTab; label: string; icon: typeof CreditCard }> = [
  { id: "planos", label: "Planos", icon: CreditCard },
  { id: "assinantes", label: "Assinantes", icon: Users },
  { id: "pendentes", label: "Pendentes", icon: Clock },
  { id: "historico", label: "Histórico", icon: History },
];

type PlanosPageProps = {
  tenantSlug: string;
  basePath: string;
  /** Descrição da página Clube (vocabulário do nicho). */
  descricao: string;
  acessoChefes: AcessoChefes;
  /** Leitura do Trato (null sem plano: mostra o exemplo). */
  leituraClube: LeituraClube | null;
};

function matchesGatilho(a: AssinaturaItem, filtro: GatilhoAssinaturaFiltro): boolean {
  if (!filtro) return true;
  if (filtro === "vencidas") return a.status === "VENCIDA";
  if (filtro === "vence_7d") {
    return a.status === "ATIVA" && a.diasRestantes != null && a.diasRestantes >= 0 && a.diasRestantes <= 7;
  }
  if (filtro === "limite_80") {
    return (
      a.status === "ATIVA" &&
      a.percentualUso != null &&
      a.percentualUso >= 80
    );
  }
  return true;
}

export function PlanosPage({
  tenantSlug,
  basePath,
  descricao,
  acessoChefes,
  leituraClube,
}: PlanosPageProps) {
  const router = useRouter();
  const novoPacoteHref = resolveTenantHref(basePath, "/catalogo/pacotes/novo");
  const [tab, setTab] = useState<PlanosTab>("planos");
  const [planos, setPlanos] = useState<PlanoItem[]>([]);
  const [resumo, setResumo] = useState<PlanosResumo>({
    totalPlanosAtivos: 0,
    totalAssinantes: 0,
    receitaMensalTotal: 0,
  });
  const [assinaturas, setAssinaturas] = useState<AssinaturaItem[]>([]);
  const [pendentes, setPendentes] = useState<AssinaturaItem[]>([]);
  const [pendentesCount, setPendentesCount] = useState(0);
  const [usos, setUsos] = useState<PlanoUsoItem[]>([]);
  const [carregando, setCarregando] = useState(true);

  const [busca, setBusca] = useState("");
  const [filtroPlano, setFiltroPlano] = useState("");
  const [filtroStatus, setFiltroStatus] = useState("");
  const [gatilhoFiltro, setGatilhoFiltro] = useState<GatilhoAssinaturaFiltro>(null);
  const [filtroUsosAssinatura, setFiltroUsosAssinatura] = useState<string | null>(null);

  const [modalAssinaturaAberto, setModalAssinaturaAberto] = useState(false);
  const [planoPreSelecionado, setPlanoPreSelecionado] = useState<string | undefined>();

  const carregarPlanos = useCallback(async () => {
    try {
      const res = await fetch(planosApiUrl(tenantSlug, "?incluirInativos=true"));
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setPlanos(data.planos);
      setResumo(data.resumo);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao carregar planos.");
    }
  }, [tenantSlug]);

  const carregarAssinaturas = useCallback(async () => {
    try {
      const res = await fetch(planosApiUrl(tenantSlug, "/assinaturas"));
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setAssinaturas(data.assinaturas);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao carregar assinaturas.");
    }
  }, [tenantSlug]);

  const carregarPendentes = useCallback(async () => {
    try {
      const res = await fetch(planosApiUrl(tenantSlug, "/assinaturas/pendentes"));
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setPendentes(data.assinaturas);
      setPendentesCount(data.pendentes);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao carregar pendentes.");
    }
  }, [tenantSlug]);

  const carregarUsos = useCallback(async (assinaturaId?: string) => {
    try {
      const qs = assinaturaId ? `?assinaturaId=${assinaturaId}` : "";
      const res = await fetch(planosApiUrl(tenantSlug, `/usos${qs}`));
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setUsos(data.usos);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao carregar histórico.");
    }
  }, [tenantSlug]);

  const recarregarTudo = useCallback(async () => {
    setCarregando(true);
    await Promise.all([
      carregarPlanos(),
      carregarAssinaturas(),
      carregarPendentes(),
      carregarUsos(),
    ]);
    setCarregando(false);
  }, [carregarPlanos, carregarAssinaturas, carregarPendentes, carregarUsos]);

  useEffect(() => {
    // Primeira carga: "carregando" já nasce true. Cada carga espera o fetch
    // antes de mudar estado (a regra não enxerga o await dentro delas).
    let vivo = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void Promise.all([carregarPlanos(), carregarAssinaturas(), carregarPendentes(), carregarUsos()]).then(() => {
      if (vivo) setCarregando(false);
    });
    return () => {
      vivo = false;
    };
  }, [carregarPlanos, carregarAssinaturas, carregarPendentes, carregarUsos]);

  useEffect(() => {
    const interval = setInterval(() => {
      carregarPendentes();
    }, POLL_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [carregarPendentes]);


  const assinaturasFiltradas = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return assinaturas.filter((a) => {
      if (a.status === "PENDENTE") return false;
      if (filtroPlano && a.plano.id !== filtroPlano) return false;
      if (filtroStatus && a.status !== filtroStatus) return false;
      if (!matchesGatilho(a, gatilhoFiltro)) return false;
      if (q && !a.cliente.nome.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [assinaturas, busca, filtroPlano, filtroStatus, gatilhoFiltro]);

  const gatilhos = useMemo(() => {
    const ativasOuVencidas = assinaturas.filter((a) => a.status !== "PENDENTE" && a.status !== "CANCELADA");
    const vencidas = ativasOuVencidas.filter((a) => a.status === "VENCIDA").length;
    const vence7d = ativasOuVencidas.filter(
      (a) => a.status === "ATIVA" && a.diasRestantes != null && a.diasRestantes >= 0 && a.diasRestantes <= 7,
    ).length;
    const limite80 = ativasOuVencidas.filter(
      (a) => a.status === "ATIVA" && a.percentualUso != null && a.percentualUso >= 80,
    ).length;
    return { vencidas, vence7d, limite80 };
  }, [assinaturas]);

  async function acaoAssinatura(id: string, acao: "aprovar" | "cancelar" | "renovar") {
    try {
      const res = await fetch(planosApiUrl(tenantSlug, `/assinaturas/${id}`), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ acao }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Erro ao atualizar.");
      const msgs = {
        aprovar: "Solicitação aprovada.",
        cancelar: "Assinatura cancelada.",
        renovar: "Assinatura renovada.",
      };
      toast.success(msgs[acao]);
      recarregarTudo();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao atualizar.");
    }
  }

  function verAssinantesPlano(planoId: string) {
    setFiltroPlano(planoId);
    setTab("assinantes");
  }

  async function alternarAtivoPlano(p: PlanoItem) {
    const acao = p.ativo ? "desativar" : "reativar";
    if (!confirm(`${acao === "desativar" ? "Desativar" : "Reativar"} "${p.nome}"?`)) return;
    try {
      const res = await fetch(planosApiUrl(tenantSlug, `/${p.id}`), {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ativo: !p.ativo }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? `Erro ao ${acao}.`);
      toast.success(p.ativo ? "Plano desativado." : "Plano reativado.");
      recarregarTudo();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : `Erro ao ${acao}.`);
    }
  }

  async function excluirPlano(p: PlanoItem) {
    if (!confirm(`Excluir "${p.nome}" permanentemente? Esta ação não pode ser desfeita.`)) return;
    try {
      const res = await fetch(planosApiUrl(tenantSlug, `/${p.id}`), {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Erro ao excluir.");
      toast.success("Plano excluído.");
      await recarregarTudo();
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao excluir.");
    }
  }

  function verUsosAssinatura(assinaturaId: string) {
    setFiltroUsosAssinatura(assinaturaId);
    carregarUsos(assinaturaId);
    setTab("historico");
  }

  const modals = (
    <>
      {modalAssinaturaAberto ? (
        <AssinaturaForm
          tenantSlug={tenantSlug}
          planos={planos}
          planoPreSelecionado={planoPreSelecionado}
          onClose={() => setModalAssinaturaAberto(false)}
          onSaved={recarregarTudo}
        />
      ) : null}
    </>
  );

  const primeiroAtivo = planos.find((p) => p.ativo)?.id;
  function candidatosDo(p: PlanoItem) {
    if (!p.ativo) return [];
    if (acessoChefes.modo === "exemplo") return p.id === primeiroAtivo ? EXEMPLO_CANDIDATOS : [];
    return leituraClube?.porPlano[p.id] ?? [];
  }

  return (
    <ProvedorChefes acesso={acessoChefes}>
    <div className={styles.wrapper}>
      <PageHeader
        title="Clube"
        description={descricao}
        actions={
          <>
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setPlanoPreSelecionado(undefined);
                setModalAssinaturaAberto(true);
              }}
              className="gap-2"
            >
              <UserPlus className="h-4 w-4" />
              Vincular cliente
            </Button>
            <Button href={novoPacoteHref} className="gap-2">
              <Plus className="h-4 w-4" />
              Novo plano do clube
            </Button>
          </>
        }
        tabs={
          <nav role="tablist" aria-label="Abas do clube" className="painel-abas">
            {TABS.map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTab(t.id)}
                  className="painel-aba"
                >
                  <Icon className="h-4 w-4" />
                  {t.label}
                  {t.id === "pendentes" && pendentesCount > 0 ? (
                    <span className="rounded-full bg-[var(--planos-warning)] px-2 py-0.5 text-xs font-bold text-[var(--background)]">
                      {pendentesCount}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>
        }
      />

      <KpiFaixa
        className="mb-6"
        itens={[
          { rotulo: "Planos ativos", valor: resumo.totalPlanosAtivos, icone: <CreditCard /> },
          { rotulo: "Assinantes", valor: resumo.totalAssinantes, icone: <Users /> },
          {
            rotulo: "Receita mensal est.",
            valor: formatarMoeda(resumo.receitaMensalTotal),
            icone: <CreditCard />,
          },
        ]}
      />

      {tab === "planos" ? (
        <Panel
          title={`${planos.length} ${plural(planos.length, "plano cadastrado", "planos cadastrados")}`}
          padded={false}
        >
          <VitoriasClube vitorias={leituraClube?.vitorias ?? []} />
          {carregando ? (
            <p className="px-5 py-10 text-center text-sm text-aco">Carregando...</p>
          ) : planos.length === 0 ? (
            <TratoSemPlano novoHref={novoPacoteHref} />
          ) : (
            <PanelRows>
              {planos.map((p, i) => (
                <PlanoCard
                  key={p.id}
                  plano={p}
                  index={i}
                  trato={
                    <TratoNoPlano
                      tenantSlug={tenantSlug}
                      planoId={p.id}
                      preco={p.preco}
                      duracaoDias={p.duracaoDias}
                      candidatos={candidatosDo(p)}
                      ativo={p.ativo}
                      atendimentosHref={resolveTenantHref(basePath, "/atendimentos")}
                      onAtivar={() => alternarAtivoPlano(p)}
                    />
                  }
                  onEditar={() =>
                    router.push(
                      resolveTenantHref(basePath, `/catalogo/pacotes/${p.id}/editar`),
                    )
                  }
                  onVerAssinantes={() => verAssinantesPlano(p.id)}
                  onAlternarAtivo={() => alternarAtivoPlano(p)}
                  onExcluir={() => excluirPlano(p)}
                />
              ))}
            </PanelRows>
          )}
        </Panel>
      ) : null}

      {tab === "assinantes" ? (
        <div className="space-y-6">
          {(gatilhos.vencidas > 0 || gatilhos.vence7d > 0 || gatilhos.limite80 > 0) ? (
            <div className={cn(styles.gatilhoScroll, "-mx-1 flex gap-4 overflow-x-auto px-1 pb-2")}>
              {gatilhos.vencidas > 0 ? (
                <button
                  type="button"
                  onClick={() =>
                    setGatilhoFiltro(gatilhoFiltro === "vencidas" ? null : "vencidas")
                  }
                  className={cn(
                    styles.gatilhoCard,
                    "rounded-2xl border p-4 text-left transition hover:shadow-md",
                  )}
                  style={{
                    borderLeftWidth: 4,
                    borderLeftColor: "var(--planos-danger)",
                    background: "color-mix(in srgb, var(--planos-danger) 10%, var(--card))",
                  }}
                >
                  <p className="font-semibold text-[var(--foreground)]">
                    🔴 {gatilhos.vencidas} assinaturas vencidas aguardando renovação
                  </p>
                </button>
              ) : null}
              {gatilhos.vence7d > 0 ? (
                <button
                  type="button"
                  onClick={() =>
                    setGatilhoFiltro(gatilhoFiltro === "vence_7d" ? null : "vence_7d")
                  }
                  className={cn(
                    styles.gatilhoCard,
                    "rounded-2xl border p-4 text-left transition hover:shadow-md",
                  )}
                  style={{
                    borderLeftWidth: 4,
                    borderLeftColor: "var(--planos-warning)",
                    background: "color-mix(in srgb, var(--planos-warning) 10%, var(--card))",
                  }}
                >
                  <p className="font-semibold text-[var(--foreground)]">
                    🟡 {gatilhos.vence7d} assinaturas vencem nos próximos 7 dias
                  </p>
                </button>
              ) : null}
              {gatilhos.limite80 > 0 ? (
                <button
                  type="button"
                  onClick={() =>
                    setGatilhoFiltro(gatilhoFiltro === "limite_80" ? null : "limite_80")
                  }
                  className={cn(
                    styles.gatilhoCard,
                    "rounded-2xl border p-4 text-left transition hover:shadow-md",
                  )}
                  style={{
                    borderLeftWidth: 4,
                    borderLeftColor: "var(--planos-info)",
                    background: "color-mix(in srgb, var(--planos-info) 10%, var(--card))",
                  }}
                >
                  <p className="font-semibold text-[var(--foreground)]">
                    🟣 {gatilhos.limite80} clientes próximos do limite de usos (&gt;80%)
                  </p>
                </button>
              ) : null}
            </div>
          ) : null}

          <Panel padded={false}>
          <div className="flex flex-wrap items-center gap-3 border-b border-border px-5 py-4">
            <div className="relative min-w-[200px] flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted-foreground)]" />
              <input
                className={cn(styles.input, styles.inputWithIcon)}
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Buscar cliente..."
              />
            </div>
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-[var(--muted-foreground)]" />
              <select
                className={cn(styles.input, "w-auto min-w-[140px]")}
                value={filtroPlano}
                onChange={(e) => setFiltroPlano(e.target.value)}
              >
                <option value="">Todos os planos</option>
                {planos.filter((p) => p.ativo).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nome}
                  </option>
                ))}
              </select>
              <select
                className={cn(styles.input, "w-auto min-w-[120px]")}
                value={filtroStatus}
                onChange={(e) => setFiltroStatus(e.target.value)}
              >
                <option value="">Todos os status</option>
                <option value="ATIVA">Ativa</option>
                <option value="VENCIDA">Vencida</option>
                <option value="CANCELADA">Cancelada</option>
              </select>
            </div>
          </div>

          <PanelRows>
            {assinaturasFiltradas.length === 0 ? (
              <li className="py-12 text-center text-sm text-aco">
                Nenhuma assinatura encontrada.
              </li>
            ) : (
              assinaturasFiltradas.map((a) => (
                <AssinaturaCard
                  key={a.id}
                  assinatura={a}
                  onRenovar={() => acaoAssinatura(a.id, "renovar")}
                  onCancelar={() => {
                    if (confirm(`Cancelar assinatura de ${a.cliente.nome}?`)) {
                      acaoAssinatura(a.id, "cancelar");
                    }
                  }}
                  onVerUsos={() => verUsosAssinatura(a.id)}
                />
              ))
            )}
          </PanelRows>
          </Panel>
        </div>
      ) : null}

      {tab === "pendentes" ? (
        <Panel title="Solicitações pendentes" padded={false}>
          {pendentes.length === 0 ? (
            <EmptyState
              icone={<Inbox />}
              titulo="Nenhuma solicitação pendente"
              texto="Solicitações feitas pelo app aparecem aqui."
            />
          ) : (
            <PanelRows>
              {pendentes.map((a) => (
                <li key={a.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-foreground">{a.cliente.nome}</p>
                    <p className="text-sm text-aco">
                      Plano: <strong className="text-foreground">{a.plano.nome}</strong> —{" "}
                      {formatarMoeda(a.plano.preco)} · Solicitado em{" "}
                      {formatarDataHora(new Date(a.criadoEm))}
                    </p>
                    {a.observacao ? (
                      <p className="mt-2 text-sm text-foreground">{a.observacao}</p>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => acaoAssinatura(a.id, "aprovar")}
                    >
                      Aprovar
                    </Button>
                    <RowMenu
                      itens={[
                        {
                          label: "Recusar",
                          destrutivo: true,
                          onSelect: () => acaoAssinatura(a.id, "cancelar"),
                        },
                      ]}
                    />
                  </div>
                </li>
              ))}
            </PanelRows>
          )}
        </Panel>
      ) : null}

      {tab === "historico" ? (
        <Panel
          title="Histórico de usos"
          padded={false}
          action={
            filtroUsosAssinatura ? (
              <button
                type="button"
                onClick={() => {
                  setFiltroUsosAssinatura(null);
                  carregarUsos();
                }}
                className="text-sm font-medium text-foreground underline-offset-4 hover:underline"
              >
                Ver todos
              </button>
            ) : null
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--border)] bg-[color-mix(in_srgb,var(--foreground)_4%,var(--card))]">
                  <th className="px-4 py-3 font-semibold">Data</th>
                  <th className="px-4 py-3 font-semibold">Cliente</th>
                  <th className="px-4 py-3 font-semibold">Plano</th>
                  <th className="px-4 py-3 font-semibold">Serviço</th>
                  <th className="px-4 py-3 font-semibold">Agendamento</th>
                </tr>
              </thead>
              <tbody>
                {usos.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-12 text-center text-[var(--muted-foreground)]">
                      Nenhum uso registrado.
                    </td>
                  </tr>
                ) : (
                  usos.map((u) => (
                    <tr key={u.id} className={cn(styles.zebraRow, "border-b border-[var(--border)] last:border-0")}>
                      <td className="px-4 py-3">{formatarDataHora(new Date(u.consumidoEm))}</td>
                      <td className="px-4 py-3">{u.cliente.nome}</td>
                      <td className="px-4 py-3">{u.plano.nome}</td>
                      <td className="px-4 py-3">{u.servico?.nome ?? "—"}</td>
                      <td className="px-4 py-3">
                        {u.agendamento
                          ? formatarDataHora(new Date(u.agendamento.dataHoraInicio))
                          : "—"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Panel>
      ) : null}

      {modals}
    </div>
    </ProvedorChefes>
  );
}
