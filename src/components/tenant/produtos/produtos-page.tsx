"use client";

import { CategoriaForm } from "@/components/tenant/produtos/categoria-form";
import { EstoqueModal } from "@/components/tenant/produtos/estoque-modal";
import {
  GatilhosCard,
  matchesGatilhoFiltro,
} from "@/components/tenant/produtos/gatilhos-card";
import { ProdutoCard } from "@/components/tenant/produtos/produto-card";
import { ReservasPanel } from "@/components/tenant/produtos/reservas-panel";
import styles from "@/components/tenant/produtos/produtos.module.css";
import type {
  AgendamentoDiaItem,
  CategoriaItem,
  GatilhoFiltro,
  MovimentacaoItem,
  ProdutoItem,
  ProdutosTab,
  ReservaItem,
  VendaItem,
} from "@/components/tenant/produtos/types";
import { VendaForm } from "@/components/tenant/produtos/venda-form";
import { formatarDataHora, formatarMoeda } from "@/lib/format";
import { produtosApiUrl } from "@/lib/produtos-api";
import { cn } from "@/lib/cn";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { KpiFaixa } from "@/components/ui/kpi-faixa";
import { Panel, PanelRows } from "@/components/ui/panel";
import { resolveTenantHref } from "@/lib/tenant-href";
import {
  AlertTriangle,
  BarChart3,
  Bookmark,
  Filter,
  FolderPlus,
  Package,
  PackageCheck,
  PackageOpen,
  PackagePlus,
  Plus,
  Search,
  ShoppingCart,
  TrendingUp,
  X,
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

const POLL_INTERVAL_MS = 30_000;

const TABS: Array<{
  id: ProdutosTab;
  label: string;
  icon: typeof Package;
}> = [
  { id: "produtos", label: "Produtos", icon: Package },
  { id: "vendas", label: "Vendas", icon: ShoppingCart },
  { id: "reservas", label: "Reservas", icon: Bookmark },
  { id: "estoque", label: "Estoque", icon: BarChart3 },
];

type ProdutosPageProps = {
  tenantSlug: string;
  basePath: string;
  responsavelNome: string;
};

function estoqueIcone(atual: number, minimo: number) {
  if (atual <= minimo) return { emoji: "🔴", label: "Crítico" };
  if (atual <= minimo * 2) return { emoji: "🟡", label: "Atenção" };
  return { emoji: "🟢", label: "OK" };
}

function movBadgeClass(tipo: string) {
  if (tipo === "ENTRADA") return styles.badgeEntrada;
  if (tipo === "SAIDA") return styles.badgeSaida;
  return styles.badgeAjuste;
}

export function ProdutosPage({
  tenantSlug,
  basePath,
  responsavelNome,
}: ProdutosPageProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const novoProdutoHref = resolveTenantHref(basePath, "/catalogo/produtos/novo");
  const [tab, setTab] = useState<ProdutosTab>("produtos");
  const [produtos, setProdutos] = useState<ProdutoItem[]>([]);
  const [categorias, setCategorias] = useState<CategoriaItem[]>([]);
  const [movimentacoes, setMovimentacoes] = useState<MovimentacaoItem[]>([]);
  const [vendas, setVendas] = useState<VendaItem[]>([]);
  const [agendamentosDia, setAgendamentosDia] = useState<AgendamentoDiaItem[]>([]);
  const [reservas, setReservas] = useState<ReservaItem[]>([]);
  const [reservasPendentes, setReservasPendentes] = useState(0);
  const [busca, setBusca] = useState("");
  const [categoriaFiltro, setCategoriaFiltro] = useState("");
  const [gatilhoFiltro, setGatilhoFiltro] = useState<GatilhoFiltro>(null);
  const [carregando, setCarregando] = useState(true);

  const [modalCategoria, setModalCategoria] = useState(false);
  const [modalVenda, setModalVenda] = useState<{
    agendamento?: AgendamentoDiaItem;
    produto?: ProdutoItem;
  } | null>(null);
  const [modalEstoque, setModalEstoque] = useState<ProdutoItem | null>(null);
  const [movimentacoesProduto, setMovimentacoesProduto] = useState<string | null>(null);

  const carregarProdutos = useCallback(async () => {
    try {
      const res = await fetch(
        produtosApiUrl(tenantSlug, "?movimentacoes=true&incluirInativos=true"),
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setProdutos(data.produtos);
      setCategorias(data.categorias);
      setMovimentacoes(data.movimentacoes ?? []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao carregar produtos.");
    }
  }, [tenantSlug]);

  const carregarVendas = useCallback(async () => {
    try {
      const [vRes, aRes] = await Promise.all([
        fetch(produtosApiUrl(tenantSlug, "/vendas")),
        fetch(produtosApiUrl(tenantSlug, "/vendas/dia")),
      ]);
      const vData = await vRes.json();
      const aData = await aRes.json();
      if (!vRes.ok) throw new Error(vData.error);
      if (!aRes.ok) throw new Error(aData.error);
      setVendas(vData.vendas);
      setAgendamentosDia(aData.agendamentos);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao carregar vendas.");
    }
  }, [tenantSlug]);

  const carregarReservas = useCallback(async () => {
    try {
      const res = await fetch(produtosApiUrl(tenantSlug, "/reservas"));
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setReservas(data.reservas);
      setReservasPendentes(data.pendentes);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao carregar reservas.");
    }
  }, [tenantSlug]);

  const recarregarTudo = useCallback(async () => {
    setCarregando(true);
    await Promise.all([carregarProdutos(), carregarVendas(), carregarReservas()]);
    setCarregando(false);
  }, [carregarProdutos, carregarVendas, carregarReservas]);

  useEffect(() => {
    recarregarTudo();
  }, [recarregarTudo]);

  useEffect(() => {
    if (searchParams.get("novo") === "1") {
      router.replace(novoProdutoHref);
    }
  }, [searchParams, router, novoProdutoHref]);

  useEffect(() => {
    const interval = setInterval(() => {
      carregarReservas();
      if (tab === "vendas") carregarVendas();
    }, POLL_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [tab, carregarReservas, carregarVendas]);

  const produtosAtivos = useMemo(
    () => produtos.filter((p) => p.ativo),
    [produtos],
  );

  const estoqueCritico = useMemo(
    () => produtosAtivos.filter((p) => p.estoque <= p.estoqueMinimo).length,
    [produtosAtivos],
  );

  const produtosFiltrados = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return produtos.filter((p) => {
      if (categoriaFiltro && p.categoriaId !== categoriaFiltro) return false;
      if (!matchesGatilhoFiltro(p, gatilhoFiltro)) return false;
      if (q && !p.nome.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [produtos, busca, categoriaFiltro, gatilhoFiltro]);

  const movsFiltradas = movimentacoesProduto
    ? movimentacoes.filter((m) => m.produtoId === movimentacoesProduto)
    : movimentacoes;

  async function alternarAtivoProduto(p: ProdutoItem) {
    const acao = p.ativo ? "desativar" : "reativar";
    if (!confirm(`${acao === "desativar" ? "Desativar" : "Reativar"} "${p.nome}"?`)) return;
    try {
      const res = await fetch(produtosApiUrl(tenantSlug, `/${p.id}`), {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ativo: !p.ativo }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? `Erro ao ${acao}.`);
      toast.success(p.ativo ? "Produto desativado." : "Produto reativado.");
      recarregarTudo();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : `Erro ao ${acao}.`);
    }
  }

  async function excluirProduto(p: ProdutoItem) {
    if (!confirm(`Excluir "${p.nome}" permanentemente? Esta ação não pode ser desfeita.`)) return;
    try {
      const res = await fetch(produtosApiUrl(tenantSlug, `/${p.id}`), {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Erro ao excluir.");
      toast.success("Produto excluído.");
      await recarregarTudo();
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao excluir.");
    }
  }

  const modals = (
    <>
      {modalCategoria ? (
        <CategoriaForm
          tenantSlug={tenantSlug}
          onClose={() => setModalCategoria(false)}
          onSaved={carregarProdutos}
        />
      ) : null}

      {modalVenda ? (
        <VendaForm
          tenantSlug={tenantSlug}
          produtos={produtosAtivos}
          agendamento={modalVenda.agendamento}
          produtoInicial={modalVenda.produto}
          onClose={() => setModalVenda(null)}
          onSaved={recarregarTudo}
        />
      ) : null}

      {modalEstoque ? (
        <EstoqueModal
          tenantSlug={tenantSlug}
          produto={modalEstoque}
          onClose={() => setModalEstoque(null)}
          onSaved={recarregarTudo}
        />
      ) : null}
    </>
  );

  return (
    <div className={cn(styles.wrapper, "space-y-6")}>
      <KpiFaixa
        itens={[
          { rotulo: "Produtos ativos", valor: produtosAtivos.length, icone: <PackageCheck /> },
          { rotulo: "Vendas hoje", valor: vendas.length, icone: <TrendingUp /> },
          {
            rotulo: "Estoque crítico",
            valor: (
              <span className={cn(estoqueCritico > 0 && "plataforma-texto-perigo")}>
                {estoqueCritico}
              </span>
            ),
            icone: <AlertTriangle />,
          },
        ]}
      />

      <nav role="tablist" aria-label="Abas de produtos" className="painel-abas rounded-xl border border-border bg-surface px-5">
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
              {t.id === "reservas" && reservasPendentes > 0 ? (
                <span
                  className="ml-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-xs font-bold"
                  style={{
                    background: "var(--accent)",
                    color: "var(--accent-contrast)",
                  }}
                >
                  {reservasPendentes}
                </span>
              ) : null}
            </button>
          );
        })}
      </nav>

      {carregando && produtos.length === 0 ? (
        <p className="text-sm text-[var(--muted-foreground)]">Carregando…</p>
      ) : null}

      {tab === "produtos" ? (
        <>
          <GatilhosCard
            produtos={produtosAtivos}
            onFiltroEstoqueCritico={() => setGatilhoFiltro("estoque_critico")}
            onFiltroParado={() => setGatilhoFiltro("parado")}
            onPromocaoProduto={(p) => {
              router.push(
                resolveTenantHref(basePath, `/catalogo/produtos/${p.id}/editar`),
              );
            }}
          />

          <Panel padded={false}>
          {/* Barra de filtros */}
          <div className="flex flex-col gap-4 border-b border-border px-5 py-4 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setModalCategoria(true)}
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--card)] px-5 py-2.5 text-sm font-medium text-[var(--foreground)] transition hover:bg-[color-mix(in_srgb,var(--foreground)_4%,var(--card))]"
              >
                <FolderPlus className="h-4 w-4" />
                Categorias
              </button>
            </div>
            <div className="flex flex-wrap gap-3">
              <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted-foreground)]" />
                <input
                  type="search"
                  placeholder="Buscar produto..."
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  className={cn(styles.input, styles.inputWithIcon)}
                />
              </div>
              <div className="relative min-w-[180px]">
                <Filter className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted-foreground)]" />
                <select
                  value={categoriaFiltro}
                  onChange={(e) => setCategoriaFiltro(e.target.value)}
                  className={cn(styles.input, styles.inputWithIcon, "appearance-none pr-8")}
                >
                  <option value="">Todas categorias</option>
                  {categorias.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nome}
                    </option>
                  ))}
                </select>
              </div>
              {gatilhoFiltro ? (
                <button
                  type="button"
                  onClick={() => setGatilhoFiltro(null)}
                  className="inline-flex items-center gap-1 rounded-xl border border-[var(--border)] px-3 py-2 text-sm text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                >
                  <X className="h-4 w-4" />
                  Limpar filtro
                </button>
              ) : null}
            </div>
          </div>

          {produtos.length === 0 && !carregando ? (
            <EmptyState
              icone={<PackageOpen />}
              titulo="Nenhum produto cadastrado"
              texto="Adicione seu primeiro produto para começar a vender."
              acao={<Button href={novoProdutoHref}>Adicionar produto</Button>}
            />
          ) : (
            <PanelRows>
              {produtosFiltrados.map((p) => (
                <ProdutoCard
                  key={p.id}
                  produto={p}
                  onEditar={() => {
                    router.push(
                      resolveTenantHref(
                        basePath,
                        `/catalogo/produtos/${p.id}/editar`,
                      ),
                    );
                  }}
                  onVender={() => setModalVenda({ produto: p })}
                  onMovimentacoes={() =>
                    setMovimentacoesProduto(
                      movimentacoesProduto === p.id ? null : p.id,
                    )
                  }
                  onAjustarEstoque={() => setModalEstoque(p)}
                  onAlternarAtivo={() => alternarAtivoProduto(p)}
                  onExcluir={() => excluirProduto(p)}
                />
              ))}
            </PanelRows>
          )}
          </Panel>

          {movimentacoesProduto ? (
            <div className="overflow-hidden rounded-xl border border-border bg-surface">
              <div className="border-b border-[var(--border)] bg-[color-mix(in_srgb,var(--foreground)_4%,var(--card))] px-4 py-3">
                <h3 className="text-sm font-semibold text-[var(--foreground)]">
                  Movimentações do produto
                </h3>
              </div>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[var(--border)] text-left text-[var(--muted-foreground)]">
                    <th className="px-4 py-3 font-medium">Data</th>
                    <th className="px-4 py-3 font-medium">Tipo</th>
                    <th className="px-4 py-3 font-medium">Qtd</th>
                    <th className="px-4 py-3 font-medium">Motivo</th>
                  </tr>
                </thead>
                <tbody>
                  {movsFiltradas.map((m) => (
                    <tr
                      key={m.id}
                      className={cn(styles.zebraRow, "border-b border-[var(--border)]")}
                    >
                      <td className="px-4 py-3 text-[var(--foreground)]">
                        {formatarDataHora(new Date(m.criadoEm))}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={cn(
                            movBadgeClass(m.tipo),
                            "rounded-full px-2.5 py-0.5 text-xs font-medium",
                          )}
                        >
                          {m.tipo}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-[var(--foreground)]">{m.quantidade}</td>
                      <td className="px-4 py-3 text-[var(--muted-foreground)]">
                        {m.motivo ?? "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </>
      ) : null}

      {tab === "vendas" ? (
        <div className="space-y-6">
          <Panel title="Vincular ao atendimento do dia">
            {agendamentosDia.length === 0 ? (
              <p className="text-sm text-[var(--muted-foreground)]">
                Nenhum atendimento concluído hoje sem produtos vinculados.
              </p>
            ) : (
              <ul className="panel-linhas -mx-5 -my-5">
                {agendamentosDia.map((a) => (
                  <li
                    key={a.id}
                    className="flex flex-col gap-3 px-5 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="text-sm text-[var(--foreground)]">
                      <span className="font-semibold">{a.horario}</span>
                      <span className="mx-2 text-[var(--muted-foreground)]">·</span>
                      {a.clienteNome}
                      <span className="mx-2 text-[var(--muted-foreground)]">·</span>
                      {a.profissionalNome}
                      <span className="mx-2 text-[var(--muted-foreground)]">·</span>
                      {a.servicoNome}
                    </div>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => setModalVenda({ agendamento: a })}
                      className="gap-2"
                    >
                      <ShoppingCart className="h-4 w-4" />
                      Adicionar produtos
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel
            title="Vendas de hoje"
            padded={false}
            action={
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setModalVenda({})}
                className="gap-2"
              >
                <Plus className="h-4 w-4" />
                Registrar venda avulsa
              </Button>
            }
          >
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-[color-mix(in_srgb,var(--foreground)_4%,var(--card))] text-left text-[var(--muted-foreground)]">
                    <th className="px-4 py-3 font-medium">Produto</th>
                    <th className="px-4 py-3 font-medium">Qtd</th>
                    <th className="px-4 py-3 font-medium">Valor</th>
                    <th className="px-4 py-3 font-medium">Cliente</th>
                    <th className="px-4 py-3 font-medium">Atendimento</th>
                    <th className="px-4 py-3 font-medium">Horário</th>
                  </tr>
                </thead>
                <tbody>
                  {vendas.map((v) => (
                    <tr
                      key={v.id}
                      className={cn(styles.zebraRow, "border-b border-[var(--border)]")}
                    >
                      <td className="px-4 py-3 font-medium text-[var(--foreground)]">
                        {v.produtoNome}
                      </td>
                      <td className="px-4 py-3 text-[var(--foreground)]">{v.quantidade}</td>
                      <td className="px-4 py-3 font-medium text-[var(--foreground)]">
                        {formatarMoeda(v.total)}
                      </td>
                      <td className="px-4 py-3 text-[var(--muted-foreground)]">
                        {v.clienteNome ?? "—"}
                      </td>
                      <td className="px-4 py-3 text-[var(--muted-foreground)]">
                        {v.atendimentoLabel ?? "—"}
                      </td>
                      <td className="px-4 py-3 text-[var(--muted-foreground)]">{v.horario}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>
      ) : null}

      {tab === "reservas" ? (
        <ReservasPanel
          tenantSlug={tenantSlug}
          reservas={reservas}
          onAtualizado={carregarReservas}
        />
      ) : null}

      {tab === "estoque" ? (
        <div className="space-y-6">
          <div className="overflow-x-auto rounded-xl border border-border bg-surface">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--border)] bg-[color-mix(in_srgb,var(--foreground)_4%,var(--card))] text-left text-[var(--muted-foreground)]">
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Produto</th>
                  <th className="px-4 py-3 font-medium">Categoria</th>
                  <th className="px-4 py-3 font-medium">Estoque</th>
                  <th className="px-4 py-3 font-medium">Mínimo</th>
                  <th className="px-4 py-3 font-medium">Última mov.</th>
                  <th className="px-4 py-3 font-medium">Ação</th>
                </tr>
              </thead>
              <tbody>
                {produtosAtivos.map((p) => {
                  const st = estoqueIcone(p.estoque, p.estoqueMinimo);
                  return (
                    <tr
                      key={p.id}
                      className={cn(styles.zebraRow, "border-b border-[var(--border)]")}
                    >
                      <td className="px-4 py-3">
                        <span title={st.label}>
                          {st.emoji} {st.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-medium text-[var(--foreground)]">
                        {p.nome}
                      </td>
                      <td className="px-4 py-3 text-[var(--muted-foreground)]">
                        {p.categoria?.nome ?? "—"}
                      </td>
                      <td className="px-4 py-3 font-semibold text-[var(--foreground)]">
                        {p.estoque}
                      </td>
                      <td className="px-4 py-3 text-[var(--muted-foreground)]">
                        {p.estoqueMinimo}
                      </td>
                      <td className="px-4 py-3 text-[var(--muted-foreground)]">
                        {p.ultimaMovimentacao
                          ? `${p.ultimaMovimentacao.tipo} — ${formatarDataHora(new Date(p.ultimaMovimentacao.criadoEm))}`
                          : "—"}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => setModalEstoque(p)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs font-medium text-[var(--foreground)] hover:bg-[color-mix(in_srgb,var(--foreground)_4%,var(--card))]"
                        >
                          <PackagePlus className="h-3.5 w-3.5" />
                          Ajustar
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <section>
            <h2 className="mb-4 text-base font-semibold text-[var(--foreground)]">
              Histórico de movimentações
            </h2>
            <div className="overflow-hidden rounded-2xl border border-[var(--border)]">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-[color-mix(in_srgb,var(--foreground)_4%,var(--card))] text-left text-[var(--muted-foreground)]">
                    <th className="px-4 py-3 font-medium">Data</th>
                    <th className="px-4 py-3 font-medium">Produto</th>
                    <th className="px-4 py-3 font-medium">Tipo</th>
                    <th className="px-4 py-3 font-medium">Qtd</th>
                    <th className="px-4 py-3 font-medium">Motivo</th>
                    <th className="px-4 py-3 font-medium">Responsável</th>
                  </tr>
                </thead>
                <tbody>
                  {movimentacoes.map((m) => (
                    <tr
                      key={m.id}
                      className={cn(styles.zebraRow, "border-b border-[var(--border)]")}
                    >
                      <td className="px-4 py-3 text-[var(--foreground)]">
                        {formatarDataHora(new Date(m.criadoEm))}
                      </td>
                      <td className="px-4 py-3 text-[var(--foreground)]">{m.produtoNome}</td>
                      <td className="px-4 py-3">
                        <span
                          className={cn(
                            movBadgeClass(m.tipo),
                            "rounded-full px-2.5 py-0.5 text-xs font-medium",
                          )}
                        >
                          {m.tipo}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-[var(--foreground)]">{m.quantidade}</td>
                      <td className="px-4 py-3 text-[var(--muted-foreground)]">
                        {m.motivo ?? "—"}
                      </td>
                      <td className="px-4 py-3 text-[var(--muted-foreground)]">
                        {responsavelNome}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      ) : null}

      {modals}
    </div>
  );
}
