"use client";

import {
  buscarDadosFinanceiros,
  type MovimentoFinanceiroItem,
} from "@/actions/tenant/financeiro";
import { FinanceiroMeiAlerta } from "@/components/tenant/financeiro-mei-alerta";
import { FinanceiroChart } from "@/components/tenant/financeiro-chart";
import { FinanceiroChartDespesas } from "@/components/tenant/financeiro-chart-despesas";
import { FinanceiroChartReceitaProfissional } from "@/components/tenant/financeiro-chart-receita-profissional";
import { FinanceiroContasRecorrentes } from "@/components/tenant/financeiro-contas-recorrentes";
import { FinanceiroLancamentoModal } from "@/components/tenant/financeiro-lancamento-modal";
import { FinanceiroMovimentosTable } from "@/components/tenant/financeiro-movimentos-table";
import { FinanceiroRankingTable } from "@/components/tenant/financeiro-ranking-table";
import { FinanceiroSobrou } from "@/components/tenant/financeiro-sobrou";
import { FinanceiroResumoCards } from "@/components/tenant/financeiro-resumo-cards";
import { FinanceiroResumoTexto } from "@/components/tenant/financeiro-resumo-texto";
import styles from "@/components/tenant/financeiro.module.css";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { PANEL_INPUT_CLASS } from "@/components/ui/panel-input";
import { cn } from "@/lib/cn";
import { Panel } from "@/components/ui/panel";
import type { FiltroPeriodo, FiltroPeriodoTipo } from "@/lib/financeiro-periodo";
import { getTenantAppPath } from "@/lib/tenant-app-path";
import { Calendar, FileText, Plus } from "lucide-react";
import { useCallback, useEffect, useState, useTransition, type ReactNode } from "react";

export type FinanceiroViewSecao = "resumo" | "movimentacoes" | "todo";

type FinanceiroViewProps = {
  tenantSlug: string;
  profissionais: Array<{ value: string; label: string }>;
  nicho?: string | null;
  /**
   * Divide o conteúdo em seções (usado pelas abas do Financeiro):
   * - "resumo": KPIs, gráficos, ranking (default histórico = "todo")
   * - "movimentacoes": tabela de movimentos + contas recorrentes
   * - "todo": renderiza tudo (comportamento anterior)
   */
  secao?: FinanceiroViewSecao;
  /** Abas do Financeiro, logo abaixo do título. */
  abas?: ReactNode;
};

type DadosFinanceiros = Awaited<ReturnType<typeof buscarDadosFinanceiros>>;

export function FinanceiroView({
  tenantSlug,
  profissionais,
  nicho,
  secao = "todo",
  abas,
}: FinanceiroViewProps) {
  const [filtroTipo, setFiltroTipo] = useState<FiltroPeriodoTipo>("mes-atual");
  const [customInicio, setCustomInicio] = useState("");
  const [customFim, setCustomFim] = useState("");
  const [dados, setDados] = useState<DadosFinanceiros | null>(null);
  const [modalAberto, setModalAberto] = useState(false);
  const [tipoNovo, setTipoNovo] = useState<"RECEITA" | "DESPESA" | undefined>();
  const [movimentoEdicao, setMovimentoEdicao] =
    useState<MovimentoFinanceiroItem | null>(null);
  const [loading, startLoading] = useTransition();

  const buildFiltro = useCallback((): FiltroPeriodo => {
    if (filtroTipo === "custom") {
      return { tipo: "custom", inicio: customInicio, fim: customFim };
    }

    return { tipo: filtroTipo };
  }, [filtroTipo, customInicio, customFim]);

  const loadDados = useCallback(() => {
    const filtro = buildFiltro();

    if (filtro.tipo === "custom" && (!filtro.inicio || !filtro.fim)) {
      return;
    }

    startLoading(async () => {
      const result = await buscarDadosFinanceiros(tenantSlug, filtro);
      setDados(result);
    });
  }, [tenantSlug, buildFiltro]);

  useEffect(() => {
    loadDados();
  }, [loadDados]);

  function handleEditar(movimento: MovimentoFinanceiroItem) {
    setMovimentoEdicao(movimento);
    setModalAberto(true);
  }

  function handleNovo(tipo?: "RECEITA" | "DESPESA") {
    setMovimentoEdicao(null);
    setTipoNovo(tipo);
    setModalAberto(true);
  }

  return (
    <div className={styles.financeiroRoot}>
      <header>
        <PageHeader
          title="Financeiro"
          description="Acompanhe receitas, despesas e o desempenho por profissional."
          actions={
            <>
              <Button
                type="button"
                variant="secondary"
                href={getTenantAppPath(tenantSlug, "/financeiro/extrato-ir")}
                className="shrink-0 gap-2"
              >
                <FileText className="h-4 w-4" />
                Extrato para IR
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => handleNovo("DESPESA")}
                className="shrink-0 gap-2"
              >
                <Plus className="h-4 w-4" />
                Lançar despesa
              </Button>
              <Button type="button" onClick={() => handleNovo()} className="shrink-0 gap-2">
                <Plus className="h-4 w-4" />
                Novo lançamento
              </Button>
            </>
          }
          tabs={abas}
        />

      </header>

      <Panel className="mb-6">
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["mes-atual", "Mês atual"],
              ["mes-anterior", "Mês anterior"],
              ["custom", "Intervalo"],
            ] as Array<[FiltroPeriodoTipo, string]>
          ).map(([tipo, label]) => (
            <button
              key={tipo}
              type="button"
              className={cn(
                styles.periodPill,
                filtroTipo === tipo && styles.periodPillActive,
              )}
              onClick={() => setFiltroTipo(tipo)}
            >
              <Calendar className="h-4 w-4" strokeWidth={1.75} />
              {label}
            </button>
          ))}
        </div>
      {filtroTipo === "custom" ? (
        <div className="mt-4 grid max-w-xl grid-cols-1 gap-3 sm:grid-cols-[1fr_1fr_auto]">
          <FormDate
            id="customInicio"
            label="De"
            value={customInicio}
            onChange={setCustomInicio}
          />
          <FormDate
            id="customFim"
            label="Até"
            value={customFim}
            onChange={setCustomFim}
          />
          <div className="flex items-end">
            <Button
              type="button"
              variant="secondary"
              className="rounded-xl"
              onClick={loadDados}
              disabled={!customInicio || !customFim}
            >
              Aplicar
            </Button>
          </div>
        </div>
      ) : null}

      </Panel>

      {loading || !dados ? (
        <Panel>
          <p className="py-6 text-center text-sm text-aco">Carregando dados financeiros...</p>
        </Panel>
      ) : (
        <div className="space-y-6">
          {secao !== "movimentacoes" ? (
            <>
              <FinanceiroSobrou
                tenantSlug={tenantSlug}
                rotuloPeriodo={dados.periodo.label}
                mesAtual={filtroTipo === "mes-atual"}
                receita={dados.resumo.receita}
                comissoes={dados.resumo.totalComissoes}
                despesas={dados.resumo.despesa}
                contasFixasAtivas={dados.contasRecorrentes.filter((c) => c.ativo).length}
                onAtualizar={loadDados}
              />
              <FinanceiroResumoCards {...dados.resumo} />
              <Panel title="Comissões do mês">
                <FinanceiroRankingTable ranking={dados.ranking} nicho={nicho} />
              </Panel>
              <FinanceiroMeiAlerta alerta={dados.alertaMEI} />
              <FinanceiroResumoTexto texto={dados.resumoTexto} />
              <FinanceiroChart dados={dados.grafico} />

              <div className="grid gap-6 lg:grid-cols-2">
                <FinanceiroChartDespesas dados={dados.despesasPorGrupo} />
                <FinanceiroChartReceitaProfissional
                  dados={dados.receitaPorProfissional}
                />
              </div>
            </>
          ) : null}

          {secao !== "resumo" ? (
            <>
              <Panel title={`Movimentos — ${dados.periodo.label}`}>
                <FinanceiroMovimentosTable
                  tenantSlug={tenantSlug}
                  movimentos={dados.movimentos}
                  onEditar={handleEditar}
                />
              </Panel>

              <FinanceiroContasRecorrentes
                tenantSlug={tenantSlug}
                contas={dados.contasRecorrentes}
                onSaved={loadDados}
              />
            </>
          ) : null}

        </div>
      )}

      {modalAberto ? (
        <FinanceiroLancamentoModal
          tenantSlug={tenantSlug}
          profissionais={profissionais}
          movimento={movimentoEdicao ?? undefined}
          tipoInicial={tipoNovo}
          onClose={() => {
            setModalAberto(false);
            setMovimentoEdicao(null);
          }}
          onSaved={loadDados}
        />
      ) : null}
    </div>
  );
}

function FormDate({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="space-y-2">
      <label
        htmlFor={id}
        className="block text-base font-medium tracking-wide text-concreto"
      >
        {label}
      </label>
      <input
        id={id}
        type="date"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={PANEL_INPUT_CLASS}
      />
    </div>
  );
}
