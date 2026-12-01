"use client";

import {
  alternarStatusServico,
  atualizarPrecoServico,
  excluirServico,
} from "@/actions/tenant/servicos";
import { ServicoExcluirModal } from "@/components/tenant/servico-excluir-modal";
import { ProvedorChefes } from "@/components/chefes/chefe-ui";
import { ConselhoCustoHora, MedidorServico, leituraExemplo } from "@/components/chefes/conselho-precos";
import type { LeituraPrecos } from "@/lib/chefes/painel/conselho-precos";
import type { AcessoChefes } from "@/lib/chefes/painel/tipos";
import { Button } from "@/components/ui/button";
import { CountedFilterChips } from "@/components/ui/counted-filter-chips";
import {
  PremiumPagination,
  usePremiumPagination,
} from "@/components/ui/premium-pagination";
import { Switch } from "@/components/ui/switch";
import {
  formatarMoedaDigitando,
  moedaDigitosParaNumero,
  numeroParaMoedaDigitos,
} from "@/lib/currency-input";
import { formatarDuracao, formatarMoeda } from "@/lib/format";
import {
  SERVICO_CATEGORIAS_PADRAO,
  ServicoIconVisual,
} from "@/lib/servico-icons";
import { resolveTenantHref } from "@/lib/tenant-href";
import { cn } from "@/lib/cn";
import { EmptyState } from "@/components/ui/empty-state";
import { Panel, PanelRows } from "@/components/ui/panel";
import { RowMenu } from "@/components/ui/row-menu";
import { Clock } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";

type ServicoItem = {
  id: string;
  nome: string;
  descricao: string | null;
  categoria: string | null;
  iconeSlug: string | null;
  imagemUrl: string | null;
  duracaoMinutos: number;
  preco: string;
  ativo: boolean;
};

type ServicosTableProps = {
  tenantSlug: string;
  basePath: string;
  servicos: ServicoItem[];
  acessoChefes: AcessoChefes;
  /** Leitura do Conselho (null sem plano: exemplo; ou sem unidade). */
  precos: LeituraPrecos | null;
};

type FiltroCategoriaServico = "todos" | string;

/** Preço direto na linha: clica, digita, Enter (ou sai do campo) salva. */
function PrecoNaLinha({ tenantSlug, servico }: { tenantSlug: string; servico: ServicoItem }) {
  const router = useRouter();
  const [editando, setEditando] = useState(false);
  const [digitos, setDigitos] = useState(() => numeroParaMoedaDigitos(servico.preco));
  const [salvando, startSalvar] = useTransition();

  function salvar() {
    const novo = moedaDigitosParaNumero(digitos);
    setEditando(false);
    if (novo === Number(servico.preco)) return;
    startSalvar(async () => {
      const r = await atualizarPrecoServico(tenantSlug, servico.id, novo);
      if (r.success) {
        toast.success(r.message);
        router.refresh();
      } else {
        toast.error(r.message);
        setDigitos(numeroParaMoedaDigitos(servico.preco));
      }
    });
  }

  if (editando) {
    return (
      <span className="relative shrink-0" onClick={(e) => e.stopPropagation()}>
        <span className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-sm text-muted">R$</span>
        <input
          autoFocus
          inputMode="numeric"
          aria-label={`Preço de ${servico.nome}`}
          value={formatarMoedaDigitando(digitos)}
          onChange={(e) => setDigitos(e.target.value.replace(/\D/g, ""))}
          onFocus={(e) => e.target.select()}
          onBlur={salvar}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
            else if (e.key === "Escape") {
              setDigitos(numeroParaMoedaDigitos(servico.preco));
              setEditando(false);
            }
          }}
          className="h-9 w-28 rounded-lg border border-border bg-surface pl-8 pr-2 text-right text-[15px] font-semibold tabular-nums text-foreground outline-none focus:border-foreground/40"
        />
      </span>
    );
  }
  return (
    <button
      type="button"
      disabled={salvando}
      onClick={(e) => {
        e.stopPropagation();
        setEditando(true);
      }}
      title="Mudar preço"
      className="shrink-0 rounded-lg px-2 py-1 text-[15px] font-semibold tabular-nums text-foreground underline decoration-dotted decoration-border underline-offset-4 hover:bg-foreground/5"
    >
      {Number(servico.preco) > 0 ? formatarMoeda(servico.preco) : "A definir"}
    </button>
  );
}

function buildCategoriaChips(servicos: ServicoItem[]) {
  const contagem = new Map<string, number>();

  for (const servico of servicos) {
    const categoria = servico.categoria?.trim();
    if (!categoria) {
      continue;
    }

    contagem.set(categoria, (contagem.get(categoria) ?? 0) + 1);
  }

  const padrao = SERVICO_CATEGORIAS_PADRAO.filter((categoria) =>
    contagem.has(categoria),
  );
  const customizadas = [...contagem.keys()]
    .filter(
      (categoria) =>
        !SERVICO_CATEGORIAS_PADRAO.includes(
          categoria as (typeof SERVICO_CATEGORIAS_PADRAO)[number],
        ),
    )
    .sort((a, b) => a.localeCompare(b, "pt-BR"));

  return [...padrao, ...customizadas].map((categoria) => ({
    value: categoria,
    label: categoria,
    count: contagem.get(categoria) ?? 0,
  }));
}

function ServicosCatalogo({
  tenantSlug,
  basePath,
  servicos,
  filtroCategoria,
  precos,
}: {
  tenantSlug: string;
  basePath: string;
  servicos: ServicoItem[];
  filtroCategoria: FiltroCategoriaServico;
  precos: LeituraPrecos | null;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [excluindoId, setExcluindoId] = useState<string | null>(null);

  const servicosFiltrados = useMemo(() => {
    if (filtroCategoria === "todos") {
      return servicos;
    }

    return servicos.filter((servico) => servico.categoria === filtroCategoria);
  }, [servicos, filtroCategoria]);

  const pagination = usePremiumPagination(servicosFiltrados);
  const servicoExcluindo = servicos.find((s) => s.id === excluindoId);

  function handleToggleStatus(servicoId: string) {
    startTransition(async () => {
      const result = await alternarStatusServico(tenantSlug, servicoId);

      if (result.success) {
        toast.success(result.message);
        router.refresh();
        return;
      }

      toast.error(result.message);
    });
  }

  function handleConfirmarExclusao() {
    if (!excluindoId) {
      return;
    }

    startTransition(async () => {
      const result = await excluirServico(tenantSlug, excluindoId);

      if (result.success) {
        toast.success(result.message);
        setExcluindoId(null);
        router.refresh();
        return;
      }

      toast.error(result.message);
      setExcluindoId(null);
    });
  }

  if (servicos.length === 0) {
    return (
      <EmptyState
        titulo="Nenhum serviço cadastrado ainda"
        texto="Cadastre o primeiro: ele aparece na agenda e no seu site."
        acao={
          <Button href={resolveTenantHref(basePath, "/catalogo/servicos/novo")}>
            Cadastrar primeiro serviço
          </Button>
        }
      />
    );
  }

  return (
    <>
      {servicosFiltrados.length === 0 ? (
        <p className="px-5 py-10 text-center text-sm text-aco">
          Nenhum serviço nesta categoria.
        </p>
      ) : (
        <>
          <PanelRows>
            {pagination.paginatedItems.map((servico) => (
              <li
                key={servico.id}
                onClick={() =>
                  router.push(resolveTenantHref(basePath, `/catalogo/servicos/${servico.id}/editar`))
                }
                className={cn(
                  "flex cursor-pointer items-center gap-4 px-5 py-3 hover:bg-foreground/[0.03]",
                  !servico.ativo && "opacity-70",
                )}
              >
                <ServicoIconVisual
                  iconeSlug={servico.iconeSlug}
                  imagemUrl={servico.imagemUrl}
                  nome={servico.nome}
                  size="sm"
                  className="size-12 shrink-0 overflow-hidden rounded-lg [&_svg]:size-6"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] font-semibold text-foreground" title={servico.nome}>
                    {servico.nome}
                  </p>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-sm text-aco">
                    {servico.categoria ? <span>{servico.categoria}</span> : null}
                    {servico.categoria ? <span aria-hidden>·</span> : null}
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3 shrink-0" aria-hidden />
                      {formatarDuracao(servico.duracaoMinutos)}
                    </span>
                  </p>
                  {precos?.estado === "ok" && servico.ativo ? (
                    <MedidorServico
                      tenantSlug={tenantSlug}
                      servicoId={servico.id}
                      nome={servico.nome}
                      preco={Number(servico.preco)}
                      custo={precos.porServico[servico.id]}
                    />
                  ) : null}
                </div>
                <PrecoNaLinha key={servico.preco} tenantSlug={tenantSlug} servico={servico} />
                <label
                  className="flex shrink-0 cursor-pointer items-center gap-2 text-foreground"
                  onClick={(e) => e.stopPropagation()}
                >
                  <Switch
                    checked={servico.ativo}
                    disabled={isPending}
                    onCheckedChange={() => handleToggleStatus(servico.id)}
                    aria-label={servico.ativo ? "Desativar serviço" : "Ativar serviço"}
                  />
                  <span className="hidden text-sm font-medium md:inline">
                    {servico.ativo ? "Ativo" : "Inativo"}
                  </span>
                </label>
                <span onClick={(e) => e.stopPropagation()} className="shrink-0">
                <RowMenu
                  itens={[
                    {
                      label: "Editar",
                      href: resolveTenantHref(basePath, `/catalogo/servicos/${servico.id}/editar`),
                    },
                    {
                      label: "Excluir",
                      destrutivo: true,
                      disabled: isPending,
                      onSelect: () => setExcluindoId(servico.id),
                    },
                  ]}
                />
                </span>
              </li>
            ))}
          </PanelRows>

          <PremiumPagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            totalItems={pagination.totalItems}
            onPrevious={pagination.goToPrevious}
            onNext={pagination.goToNext}
          />
        </>
      )}

      {servicoExcluindo ? (
        <ServicoExcluirModal
          nome={servicoExcluindo.nome}
          onConfirm={handleConfirmarExclusao}
          onCancel={() => setExcluindoId(null)}
          isPending={isPending}
        />
      ) : null}
    </>
  );
}

export function ServicosTable({
  tenantSlug,
  basePath,
  servicos,
  acessoChefes,
  precos,
}: ServicosTableProps) {
  const [filtroCategoria, setFiltroCategoria] =
    useState<FiltroCategoriaServico>("todos");

  const chipsCategoria = useMemo(
    () => [
      { value: "todos" as const, label: "Todos", count: servicos.length },
      ...buildCategoriaChips(servicos),
    ],
    [servicos],
  );

  const leitura = acessoChefes.modo === "exemplo" ? leituraExemplo(servicos) : precos;

  return (
    <ProvedorChefes acesso={acessoChefes}>
    <Panel padded={false}>
      <ConselhoCustoHora
        leitura={leitura}
        financeiroHref={resolveTenantHref(basePath, "/financeiro")}
        atendimentosHref={resolveTenantHref(basePath, "/atendimentos")}
      />
      {chipsCategoria.length > 1 ? (
        <div className="border-b border-border px-5 py-4">
          <CountedFilterChips
            chips={chipsCategoria}
            activeValue={filtroCategoria}
            onChange={setFiltroCategoria}
          />
        </div>
      ) : null}

      <ServicosCatalogo
        tenantSlug={tenantSlug}
        basePath={basePath}
        servicos={servicos}
        filtroCategoria={filtroCategoria}
        precos={leitura}
      />
    </Panel>
    </ProvedorChefes>
  );
}
