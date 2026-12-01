"use client";

import {
  excluirMovimentoManual,
  type MovimentoFinanceiroItem,
} from "@/actions/tenant/financeiro";
import styles from "@/components/tenant/financeiro.module.css";
import { Badge } from "@/components/ui/badge";
import {
  PremiumPagination,
  usePremiumPagination,
} from "@/components/ui/premium-pagination";
import {
  FORMAS_PAGAMENTO,
  labelCategoriaMovimento,
  labelFormaPagamento,
  TODAS_CATEGORIAS_DESPESA,
  TIPOS_RECEITA,
} from "@/lib/financeiro-categorias";
import { formatarMoeda } from "@/lib/format";
import { cn } from "@/lib/cn";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Filter,
  Inbox,
  MoreVertical,
  Pencil,
  Trash2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { toast } from "sonner";

const ORIGEM_BADGE: Record<
  MovimentoFinanceiroItem["origem"],
  { label: string; style: React.CSSProperties }
> = {
  AGENDAMENTO: {
    label: "Agendamento",
    style: {
      background: "color-mix(in srgb, var(--fin-info) 14%, var(--surface))",
      color: "var(--fin-info)",
      border: "1px solid color-mix(in srgb, var(--fin-info) 25%, transparent)",
    },
  },
  MANUAL: {
    label: "Manual",
    style: {
      background: "color-mix(in srgb, var(--aco) 12%, var(--surface))",
      color: "var(--aco)",
      border: "1px solid color-mix(in srgb, var(--aco) 20%, transparent)",
    },
  },
  PRODUTO: {
    label: "Produto",
    style: {
      background: "color-mix(in srgb, var(--fin-produto) 14%, var(--surface))",
      color: "var(--fin-produto)",
      border: "1px solid color-mix(in srgb, var(--fin-produto) 25%, transparent)",
    },
  },
  PLANO: {
    label: "Plano",
    style: {
      background: "color-mix(in srgb, var(--fin-plano) 14%, var(--surface))",
      color: "var(--fin-plano)",
      border: "1px solid color-mix(in srgb, var(--fin-plano) 25%, transparent)",
    },
  },
};

function OrigemBadge({ origem }: { origem: MovimentoFinanceiroItem["origem"] }) {
  const config = ORIGEM_BADGE[origem];

  return (
    <span
      className="inline-flex items-center rounded-full px-2.5 py-0.5 text-sm font-medium"
      style={config.style}
    >
      {config.label}
    </span>
  );
}

function formatarDataCompacta(dataInput: string) {
  const [, mes, dia] = dataInput.split("-");
  return `${dia}/${mes}`;
}

type FinanceiroMovimentosTableProps = {
  tenantSlug: string;
  movimentos: MovimentoFinanceiroItem[];
  onEditar: (movimento: MovimentoFinanceiroItem) => void;
};

const TODAS_CATEGORIAS_FILTRO = [
  ...TIPOS_RECEITA.map((t) => t.label),
  ...TODAS_CATEGORIAS_DESPESA,
];

const TIPO_FILTROS: Array<{ value: "TODOS" | "RECEITA" | "DESPESA"; label: string }> = [
  { value: "TODOS", label: "Todos os tipos" },
  { value: "RECEITA", label: "Receitas" },
  { value: "DESPESA", label: "Despesas" },
];

export function FinanceiroMovimentosTable({
  tenantSlug,
  movimentos,
  onEditar,
}: FinanceiroMovimentosTableProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [filtroTipo, setFiltroTipo] = useState<"TODOS" | "RECEITA" | "DESPESA">("TODOS");
  const [filtroCategorias, setFiltroCategorias] = useState<string[]>([]);
  const [filtroFormasPagamento, setFiltroFormasPagamento] = useState<string[]>([]);
  const [itensPorPagina, setItensPorPagina] = useState(10);
  const [categoriasOpen, setCategoriasOpen] = useState(false);
  const [formasOpen, setFormasOpen] = useState(false);
  const categoriasRef = useRef<HTMLDivElement>(null);
  const formasRef = useRef<HTMLDivElement>(null);

  const movimentosFiltrados = useMemo(() => {
    return movimentos.filter((movimento) => {
      if (filtroTipo !== "TODOS" && movimento.tipo !== filtroTipo) {
        return false;
      }

      if (filtroCategorias.length > 0) {
        const categoriaLabel = labelCategoriaMovimento(
          movimento.tipo,
          movimento.categoria,
          movimento.tipoReceita,
        );
        if (!filtroCategorias.includes(categoriaLabel)) {
          return false;
        }
      }

      if (filtroFormasPagamento.length > 0) {
        if (
          !movimento.formaPagamento ||
          !filtroFormasPagamento.includes(movimento.formaPagamento)
        ) {
          return false;
        }
      }

      return true;
    });
  }, [movimentos, filtroTipo, filtroCategorias, filtroFormasPagamento]);

  const paginacao = usePremiumPagination(movimentosFiltrados, itensPorPagina);

  useEffect(() => {
    paginacao.setPage(1);
  }, [filtroTipo, filtroCategorias, filtroFormasPagamento, paginacao.setPage]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        categoriasRef.current &&
        !categoriasRef.current.contains(event.target as Node)
      ) {
        setCategoriasOpen(false);
      }
      if (formasRef.current && !formasRef.current.contains(event.target as Node)) {
        setFormasOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  function toggleCategoria(categoria: string) {
    setFiltroCategorias((prev) =>
      prev.includes(categoria)
        ? prev.filter((c) => c !== categoria)
        : [...prev, categoria],
    );
  }

  function toggleFormaPagamento(forma: string) {
    setFiltroFormasPagamento((prev) =>
      prev.includes(forma) ? prev.filter((f) => f !== forma) : [...prev, forma],
    );
  }

  function handleExcluir(movimentoId: string) {
    if (!confirm("Excluir este lançamento manual?")) {
      return;
    }

    startTransition(async () => {
      const result = await excluirMovimentoManual(tenantSlug, movimentoId);

      if (result.success) {
        toast.success(result.message);
        router.refresh();
        return;
      }

      toast.error(result.message);
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {TIPO_FILTROS.map((filtro) => (
          <button
            key={filtro.value}
            type="button"
            className={cn(
              styles.filterPill,
              filtroTipo === filtro.value && styles.filterPillActive,
            )}
            onClick={() => setFiltroTipo(filtro.value)}
          >
            <Filter className="h-3.5 w-3.5" strokeWidth={2} />
            {filtro.label}
          </button>
        ))}

        <div ref={categoriasRef} className="relative">
          <button
            type="button"
            className={cn(
              styles.filterPill,
              (filtroCategorias.length > 0 || categoriasOpen) && styles.filterPillActive,
            )}
            onClick={() => setCategoriasOpen((open) => !open)}
          >
            <Filter className="h-3.5 w-3.5" strokeWidth={2} />
            Categorias
            {filtroCategorias.length > 0 ? ` (${filtroCategorias.length})` : ""}
          </button>
          {categoriasOpen ? (
            <div className="absolute z-10 mt-1 max-h-48 w-56 overflow-y-auto rounded-xl border border-border bg-surface p-2 shadow-card">
              {TODAS_CATEGORIAS_FILTRO.map((cat) => (
                <label
                  key={cat}
                  className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-2 text-base hover:bg-concreto/5"
                >
                  <input
                    type="checkbox"
                    checked={filtroCategorias.includes(cat)}
                    onChange={() => toggleCategoria(cat)}
                    className="h-4 w-4 accent-luz-servico"
                  />
                  {cat}
                </label>
              ))}
            </div>
          ) : null}
        </div>

        <div ref={formasRef} className="relative">
          <button
            type="button"
            className={cn(
              styles.filterPill,
              (filtroFormasPagamento.length > 0 || formasOpen) && styles.filterPillActive,
            )}
            onClick={() => setFormasOpen((open) => !open)}
          >
            <Filter className="h-3.5 w-3.5" strokeWidth={2} />
            Forma de pagamento
            {filtroFormasPagamento.length > 0
              ? ` (${filtroFormasPagamento.length})`
              : ""}
          </button>
          {formasOpen ? (
            <div className="absolute z-10 mt-1 w-52 rounded-xl border border-border bg-surface p-2 shadow-card">
              {FORMAS_PAGAMENTO.map((forma) => (
                <label
                  key={forma.value}
                  className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-2 text-base hover:bg-concreto/5"
                >
                  <input
                    type="checkbox"
                    checked={filtroFormasPagamento.includes(forma.value)}
                    onChange={() => toggleFormaPagamento(forma.value)}
                    className="h-4 w-4 accent-luz-servico"
                  />
                  {forma.label}
                </label>
              ))}
            </div>
          ) : null}
        </div>
      </div>

      {movimentosFiltrados.length === 0 ? (
        <div className={styles.emptyState}>
          <div className={styles.emptyStateIcon}>
            <Inbox className="h-6 w-6" strokeWidth={1.75} />
          </div>
          <p className="text-base text-aco">
            {movimentos.length === 0
              ? "Nenhum movimento no período selecionado."
              : "Nenhum movimento corresponde aos filtros."}
          </p>
        </div>
      ) : (
        <div className={cn(styles.listaPainel, "-mx-5 border-t border-border")}>
          {paginacao.paginatedItems.map((movimento) => (
            <MovimentoCard
              key={movimento.id}
              movimento={movimento}
              isPending={isPending}
              onEditar={onEditar}
              onExcluir={handleExcluir}
            />
          ))}

          <div className="flex flex-col gap-4 pt-1 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <label
                htmlFor="financeiro-itens-por-pagina"
                className="text-sm text-muted"
              >
                Itens por página
              </label>
              <select
                id="financeiro-itens-por-pagina"
                value={itensPorPagina}
                onChange={(event) =>
                  setItensPorPagina(Number(event.target.value))
                }
                className="rounded-xl border border-concreto/12 bg-surface px-3 py-2 text-sm text-foreground outline-none focus:border-luz-servico/50"
              >
                {[10, 20, 50, 100].map((opcao) => (
                  <option key={opcao} value={opcao}>
                    {opcao}
                  </option>
                ))}
              </select>
            </div>
            <PremiumPagination
              page={paginacao.page}
              totalPages={paginacao.totalPages}
              totalItems={paginacao.totalItems}
              onPrevious={paginacao.goToPrevious}
              onNext={paginacao.goToNext}
            />
          </div>
        </div>
      )}
    </div>
  );
}

function MovimentoCard({
  movimento,
  isPending,
  onEditar,
  onExcluir,
}: {
  movimento: MovimentoFinanceiroItem;
  isPending: boolean;
  onEditar: (movimento: MovimentoFinanceiroItem) => void;
  onExcluir: (movimentoId: string) => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const isReceita = movimento.tipo === "RECEITA";
  const stripeColor = isReceita ? "var(--fin-receita)" : "var(--fin-despesa)";
  const categoriaLabel = labelCategoriaMovimento(
    movimento.tipo,
    movimento.categoria,
    movimento.tipoReceita,
  );

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }

    if (menuOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [menuOpen]);

  return (
    <div className={styles.movimentoCard}>
      <div className={styles.movimentoStripe} style={{ background: stripeColor }} />

      <div className="flex min-w-0 flex-1 flex-col gap-3 p-4 sm:flex-row sm:items-center sm:gap-4">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
            style={{
              background: `color-mix(in srgb, ${stripeColor} 14%, var(--surface))`,
              color: stripeColor,
            }}
          >
            {isReceita ? (
              <ArrowDownLeft className="h-5 w-5" strokeWidth={2} />
            ) : (
              <ArrowUpRight className="h-5 w-5" strokeWidth={2} />
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-base font-bold text-foreground">
                {formatarDataCompacta(movimento.dataInput)}
              </span>
              <Badge variant="neutral" className="text-sm">
                {categoriaLabel}
              </Badge>
              <OrigemBadge origem={movimento.origem} />
            </div>
            <p className="mt-1 truncate text-base font-semibold text-foreground">
              {movimento.descricao}
            </p>
            {movimento.formaPagamento ? (
              <p className="mt-0.5 text-base text-muted">
                {labelFormaPagamento(movimento.formaPagamento)}
              </p>
            ) : null}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-3 sm:justify-end">
          <p
            className="text-lg font-bold tabular-nums"
            style={{ color: stripeColor }}
          >
            {isReceita ? "+" : "−"}
            {formatarMoeda(movimento.valor)}
          </p>

          {movimento.origem === "MANUAL" ? (
            <div ref={menuRef} className="relative">
              <button
                type="button"
                disabled={isPending}
                onClick={() => setMenuOpen((open) => !open)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-aco transition-colors hover:bg-concreto/[0.06] hover:text-foreground disabled:opacity-60"
                aria-label="Ações do movimento"
              >
                <MoreVertical className="h-4 w-4" />
              </button>

              {menuOpen ? (
                <div className="absolute right-0 top-full z-10 mt-1 min-w-[10rem] overflow-hidden rounded-xl border border-border bg-surface py-1 shadow-lg">
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => {
                      setMenuOpen(false);
                      onEditar(movimento);
                    }}
                    className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-base text-foreground transition-colors hover:bg-concreto/[0.04] disabled:opacity-60"
                  >
                    <Pencil className="h-4 w-4 text-aco" />
                    Editar
                  </button>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => {
                      setMenuOpen(false);
                      onExcluir(movimento.id);
                    }}
                    className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-base text-error transition-colors hover:bg-concreto/[0.04] disabled:opacity-60"
                  >
                    <Trash2 className="h-4 w-4" />
                    Excluir
                  </button>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
