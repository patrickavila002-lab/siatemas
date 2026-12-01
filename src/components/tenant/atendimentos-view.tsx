"use client";

import {
  buscarAtendimentosHoje,
  chamarCliente,
  marcarFaltouAtendimento,
  type AtendimentoItem,
  type AtendimentosHojeResult,
} from "@/actions/tenant/atendimentos";
import { AtendimentoCard } from "@/components/tenant/atendimento-card";
import { AgendamentoGaveta } from "@/components/tenant/agendamento-gaveta";
import {
  CancelarHorarioDialog,
  ConcluirFolha,
  type CancelarAlvo,
  type ConcluirAlvo,
} from "@/components/tenant/agendamento-acoes";
import { PortfolioAtalhoButton } from "@/components/tenant/portfolio/portfolio-atalho-button";
import { toDateKeyBR } from "@/lib/agenda-date";
import { Button } from "@/components/ui/button";
import { CountedFilterChips } from "@/components/ui/counted-filter-chips";
import { PremiumCardGrid } from "@/components/ui/premium-card";
import {
  matchesFiltroStatus,
  type FiltroStatusAtendimento,
  type StatusVisualAtendimento,
} from "@/lib/atendimento-status";
import { abasStatusAtendimento } from "@/lib/petshop-status-operacional";
import { cn } from "@/lib/cn";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Panel } from "@/components/ui/panel";
import { ChevronDown } from "lucide-react";
import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";

const POLL_INTERVAL_MS = 30_000;

import type { ServicoOpcao } from "@/components/tenant/servicos-agendamento-selecao";

type Option = { value: string; label: string };

type AtendimentosViewProps = {
  titulo: string;
  descricao: string;
  tenantSlug: string;
  basePath: string;
  initialData: AtendimentosHojeResult;
  profissionais: Option[];
  servicos: ServicoOpcao[];
  duracaoMaximaMinutos: number;
  isPetshop?: boolean;
  isEstetica?: boolean;
  temPlanos?: boolean;
  nicho?: string | null;
  subSegmento?: string | null;
};

const ABAS_STATUS: Array<{ value: FiltroStatusAtendimento; label: string }> = [
  { value: "todos", label: "Todos" },
  { value: "aguardando", label: "Aguardando" },
  { value: "em_atendimento", label: "Em atendimento" },
  { value: "concluidos", label: "Concluídos" },
  { value: "cancelados", label: "Cancelados" },
];

function isFinalizado(visual: StatusVisualAtendimento) {
  return (
    matchesFiltroStatus(visual, "concluidos") ||
    matchesFiltroStatus(visual, "cancelados")
  );
}

/** Bloco recolhível com os atendimentos que já saíram da fila. */
function AtendimentosColapsados({
  titulo,
  itens,
}: {
  titulo: string;
  itens: AtendimentoItem[];
}) {
  const [aberto, setAberto] = useState(false);

  return (
    <section className="border-t border-border">
      <button
        type="button"
        onClick={() => setAberto((v) => !v)}
        aria-expanded={aberto}
        className="flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left text-[15px] font-medium text-foreground transition-colors duration-150 hover:bg-[color-mix(in_srgb,var(--foreground)_3%,transparent)]"
      >
        <span>
          {titulo} <span className="text-aco">({itens.length})</span>
        </span>
        <ChevronDown
          className={cn(
            "h-5 w-5 text-aco transition-transform",
            aberto && "rotate-180",
          )}
          aria-hidden
        />
      </button>
      {aberto ? (
        <ul className="divide-y divide-concreto/10 border-t border-concreto/10">
          {itens.map((item) => (
            <li
              key={item.id}
              className="flex items-center gap-3 px-5 py-2.5 text-sm"
            >
              <span className="w-12 shrink-0 tabular-nums text-aco">
                {item.horaInicio}
              </span>
              <span className="min-w-0 flex-1 truncate font-medium text-concreto">
                {item.clienteNome}
              </span>
              <span className="min-w-0 max-w-[45%] truncate text-aco">
                {item.servicoNome}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

export function AtendimentosView({
  titulo,
  descricao,
  tenantSlug,
  initialData,
  profissionais,
  servicos,
  isEstetica = false,
  temPlanos = false,
  nicho = null,
  subSegmento = null,
}: AtendimentosViewProps) {
  const searchParams = useSearchParams();
  const [data, setData] = useState(initialData);
  const [profissionalId, setProfissionalId] = useState("");
  const [filtroStatus, setFiltroStatus] =
    useState<FiltroStatusAtendimento>("todos");
  const [busca, setBusca] = useState("");
  const [buscaDebounced, setBuscaDebounced] = useState("");
  const [filaAberta, setFilaAberta] = useState(false);
  const [cancelarAlvo, setCancelarAlvo] = useState<CancelarAlvo | null>(null);
  const [concluir, setConcluir] = useState<{ alvo: ConcluirAlvo; item: AtendimentoItem } | null>(
    null,
  );
  const [isPending, startTransition] = useTransition();
  const [isRefreshing, startRefresh] = useTransition();

  useEffect(() => {
    const timer = setTimeout(() => setBuscaDebounced(busca), 300);
    return () => clearTimeout(timer);
  }, [busca]);

  useEffect(() => {
    // Links antigos (?encaixe=1, ?presencial=1) e o novo (?chegou=1) abrem a
    // mesma gaveta "Chegou sem horário".
    if (
      searchParams.get("chegou") === "1" ||
      searchParams.get("encaixe") === "1" ||
      searchParams.get("presencial") === "1"
    ) {
      setFilaAberta(true);
    }
  }, [searchParams]);

  const carregar = useCallback(() => {
    startRefresh(async () => {
      const result = await buscarAtendimentosHoje(tenantSlug, {
        profissionalId: profissionalId || undefined,
        busca: buscaDebounced || undefined,
      });
      setData(result);
    });
  }, [tenantSlug, profissionalId, buscaDebounced]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  useEffect(() => {
    const interval = setInterval(carregar, POLL_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [carregar]);

  function handleConcluir(
    id: string,
    observacao?: string,
    extras?: string[],
  ) {
    const item = [...data.agendados, ...data.semHorario].find((i) => i.id === id);
    if (!item) return;
    const coberto = item.servicosDetalhe.some((s) => s.cobertoPlano);
    setConcluir({
      item,
      alvo: {
        id,
        clienteId: item.clienteId,
        clienteNome: item.pet ? `${item.pet.nome} · ${item.clienteNome}` : item.clienteNome,
        servicoNome: item.servicoNome,
        valor: item.precoCobrado,
        coberto: coberto
          ? item.planoAtivo
            ? `Usa 1 sessão de "${item.planoAtivo.nome}"${
                item.planoAtivo.sessoesTotal != null
                  ? ` (${item.planoAtivo.sessoesRestantes} de ${item.planoAtivo.sessoesTotal})`
                  : ""
              }.`
            : "Coberto pelo plano ou pacote do cliente."
          : null,
        observacaoPet: observacao,
        extras,
      },
    });
  }

  function abrirCancelar(id: string) {
    const item = [...data.agendados, ...data.semHorario].find((i) => i.id === id);
    if (!item) return;
    setCancelarAlvo({
      id,
      clienteNome: item.pet ? `${item.pet.nome} (${item.clienteNome})` : item.clienteNome,
      dateKey: toDateKeyBR(new Date(item.dataHoraInicio)),
      horaInicio: item.horaInicio,
    });
  }

  function handleAction(
    action: (
      tenant: string,
      id: string,
      extra?: string,
    ) => Promise<{ success: boolean; message: string }>,
    id: string,
    extra?: string,
  ) {
    startTransition(async () => {
      const result = await action(tenantSlug, id, extra);
      if (result.success) {
        toast.success(result.message);
        carregar();
      } else {
        toast.error(result.message);
      }
    });
  }


  const { resumo } = data;

  // Na aba "Todos" a lista principal é só a fila (aguardando + em
  // atendimento); concluídos e cancelados descem para blocos colapsados.
  const mostraNaLista = useCallback(
    (item: AtendimentoItem) =>
      filtroStatus === "todos"
        ? !isFinalizado(item.statusVisual)
        : matchesFiltroStatus(item.statusVisual, filtroStatus),
    [filtroStatus],
  );

  const agendadosFiltrados = useMemo(
    () => data.agendados.filter(mostraNaLista),
    [data.agendados, mostraNaLista],
  );

  const semHorarioFiltrados = useMemo(
    () => data.semHorario.filter(mostraNaLista),
    [data.semHorario, mostraNaLista],
  );

  const finalizados = useMemo(() => {
    if (filtroStatus !== "todos") return { concluidos: [], cancelados: [] };
    const todos = [...data.agendados, ...data.semHorario];
    return {
      concluidos: todos.filter((item) =>
        matchesFiltroStatus(item.statusVisual, "concluidos"),
      ),
      cancelados: todos.filter((item) =>
        matchesFiltroStatus(item.statusVisual, "cancelados"),
      ),
    };
  }, [data.agendados, data.semHorario, filtroStatus]);

  const listaVazia =
    agendadosFiltrados.length === 0 && semHorarioFiltrados.length === 0;
  const listaTotalVazia =
    data.agendados.length === 0 && data.semHorario.length === 0;

  const contagemPorAba: Record<FiltroStatusAtendimento, number> = {
    todos: resumo.total,
    aguardando: resumo.aguardando,
    em_atendimento: resumo.emAtendimento,
    concluidos: resumo.concluidos,
    cancelados: resumo.cancelados,
  };


  const emptyCopy = isEstetica
    ? {
        titulo: "Nenhum atendimento hoje",
        corpo:
          "Use 'Chegou sem horário' para pôr uma cliente na fila ou acesse a Agenda para criar agendamentos.",
        busca: "Nome da cliente...",
        cancelar:
          "Esta ação não pode ser desfeita. A cliente será notificada se o WhatsApp estiver configurado.",
      }
    : {
        titulo: "Nenhum atendimento hoje",
        corpo:
          "Use 'Chegou sem horário' para pôr um cliente na fila ou acesse a Agenda para criar agendamentos.",
        busca: "Nome do cliente...",
        cancelar:
          "Esta ação não pode ser desfeita. O cliente será notificado se o WhatsApp estiver configurado.",
      };

  return (
    <>
      <PageHeader
        title={titulo}
        description={`${data.dataHojeLabel.charAt(0).toUpperCase()}${data.dataHojeLabel.slice(1)} · ${descricao}`}
        actions={
          <Button type="button" onClick={() => setFilaAberta(true)}>
            Chegou sem horário
          </Button>
        }
      />

      <Panel padded={false}>
      <div className="flex flex-col gap-4 border-b border-border px-5 py-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
          <div className="min-w-[180px]">
            <label className="premium-filter-label" htmlFor="atendimentos-profissional">
              Profissional
            </label>
            <select
              id="atendimentos-profissional"
              value={profissionalId}
              onChange={(e) => setProfissionalId(e.target.value)}
              className="premium-filter-field"
            >
              <option value="">Todos</option>
              {profissionais.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="premium-filter-label" htmlFor="atendimentos-busca">
              Busca
            </label>
            <input
              id="atendimentos-busca"
              type="search"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder={emptyCopy.busca}
              className="premium-filter-field min-w-[200px]"
            />
          </div>
        </div>

        <CountedFilterChips
          chips={abasStatusAtendimento(subSegmento).map((aba) => ({
            value: aba.value,
            label: aba.label,
            count: contagemPorAba[aba.value],
          }))}
          activeValue={filtroStatus}
          onChange={setFiltroStatus}
        />
      </div>

      <div>
        {isRefreshing && listaTotalVazia ? (
          <p className="px-5 py-10 text-center text-sm text-aco">Carregando atendimentos...</p>
        ) : null}

        {!isRefreshing && listaTotalVazia ? (
          <EmptyState
            nicho={nicho}
            titulo={emptyCopy.titulo}
            texto={emptyCopy.corpo}
            acao={
              <Button type="button" onClick={() => setFilaAberta(true)}>
                Chegou sem horário
              </Button>
            }
          />
        ) : !isRefreshing && listaVazia ? (
          <EmptyState
            nicho={nicho}
            titulo={
              filtroStatus === "todos"
                ? "Ninguém na fila agora"
                : "Nenhum atendimento neste filtro"
            }
            texto={
              filtroStatus === "todos"
                ? "Quem chegar ou tiver horário marcado aparece aqui."
                : "Tente outra aba ou ajuste os filtros de profissional e busca."
            }
          />
        ) : (
          <div className="premium-data-shell" data-accent-context="atendimentos">
            <PremiumCardGrid className="premium-card-grid--lista">
              {agendadosFiltrados.map((item) => (
                <AtendimentoCard
                  key={item.id}
                  item={item}
                  isPending={isPending}
                  subSegmento={subSegmento}
                  isEstetica={isEstetica}
                  tenantSlug={tenantSlug}
                  temPlanos={temPlanos}
                  onRefresh={carregar}
                  onChamar={(id) => handleAction(chamarCliente, id)}
                  onConcluir={(id, observacao, extras) =>
                    handleConcluir(id, observacao, extras)
                  }
                  servicos={servicos}
                  onFaltou={(id) => handleAction(marcarFaltouAtendimento, id)}
                  onCancelar={abrirCancelar}
                />
              ))}

              {semHorarioFiltrados.length > 0 ? (
                <>
                  <p className="bg-[color-mix(in_srgb,var(--foreground)_3%,transparent)] px-5 py-2 text-xs font-medium uppercase tracking-wide text-aco">
                    Atendimentos sem horário marcado
                  </p>

                  {semHorarioFiltrados.map((item) => (
                    <AtendimentoCard
                      key={item.id}
                      item={item}
                      isPending={isPending}
                      subSegmento={subSegmento}
                      isEstetica={isEstetica}
                      tenantSlug={tenantSlug}
                      temPlanos={temPlanos}
                      onRefresh={carregar}
                      onChamar={(id) => handleAction(chamarCliente, id)}
                      onConcluir={(id, observacao, extras) =>
                    handleConcluir(id, observacao, extras)
                  }
                  servicos={servicos}
                      onFaltou={(id) => handleAction(marcarFaltouAtendimento, id)}
                      onCancelar={abrirCancelar}
                    />
                  ))}
                </>
              ) : null}
            </PremiumCardGrid>
          </div>
        )}

        {!listaTotalVazia && finalizados.concluidos.length > 0 ? (
          <AtendimentosColapsados
            titulo="Concluídos"
            itens={finalizados.concluidos}
          />
        ) : null}
        {!listaTotalVazia && finalizados.cancelados.length > 0 ? (
          <AtendimentosColapsados
            titulo="Cancelados"
            itens={finalizados.cancelados}
          />
        ) : null}
      </div>
      </Panel>

      {filaAberta ? (
        <AgendamentoGaveta
          tenantSlug={tenantSlug}
          modo="fila"
          onClose={() => setFilaAberta(false)}
          onSuccess={carregar}
        />
      ) : null}

      {cancelarAlvo ? (
        <CancelarHorarioDialog
          tenantSlug={tenantSlug}
          alvo={cancelarAlvo}
          onClose={() => setCancelarAlvo(null)}
          onCancelado={carregar}
        />
      ) : null}

      {concluir ? (
        <ConcluirFolha
          tenantSlug={tenantSlug}
          alvo={concluir.alvo}
          onClose={() => setConcluir(null)}
          onConcluido={carregar}
          comPacote={isEstetica}
          depois={
            isEstetica ? (
              <div className="space-y-2">
                <p className="text-sm text-aco">Quer guardar o antes e depois desse atendimento?</p>
                <PortfolioAtalhoButton
                  tenantSlug={tenantSlug}
                  prefill={{
                    atendimentoId: concluir.item.id,
                    clienteId: concluir.item.clienteId,
                    clienteNome: concluir.item.clienteNome,
                    profissionalId: concluir.item.profissionalId,
                    servicoId: concluir.item.servicoId ?? undefined,
                    titulo: concluir.item.servicoNome !== "—" ? concluir.item.servicoNome : undefined,
                  }}
                />
              </div>
            ) : undefined
          }
        />
      ) : null}
    </>
  );
}
