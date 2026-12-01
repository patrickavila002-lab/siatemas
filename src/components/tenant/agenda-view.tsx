"use client";

import {
  buscarAgendamentosDia,
  buscarResumoMes,
} from "@/actions/tenant/agenda";
import { AgendaCalendar } from "@/components/tenant/agenda-calendar";
import {
  AgendaDayList,
  type AgendaDiaItem,
} from "@/components/tenant/agenda-day-list";
import type { GavetaDados } from "@/actions/tenant/gaveta";
import { BloquearHorarioFolha, FolgaFolha } from "@/components/tenant/agenda-bloqueios";
import {
  AgendamentoGaveta,
  type GavetaModo,
  type GavetaPrefill,
} from "@/components/tenant/agendamento-gaveta";
import { Button } from "@/components/ui/button";
import { RowMenu } from "@/components/ui/row-menu";
import { PageHeader } from "@/components/ui/page-header";
import { formatarDataCurta, toDateKeyBR } from "@/lib/agenda-date";
import type { AgendaCalendarioConfig } from "@/lib/agenda-calendario";
import {
  getProximaDataSelecionavel,
  isDateKeyPast,
  isDateKeyViewable,
} from "@/lib/agenda-calendario";
import { cn } from "@/lib/cn";
import { resolveTenantHref } from "@/lib/tenant-href";
import type { WhatsAppTemplatesConfig } from "@/lib/whatsapp-templates";
import { Ban, CalendarOff, Plus } from "lucide-react";
import { useCallback, useEffect, useState, useTransition, type ReactNode } from "react";
import { toast } from "sonner";

type Option = { value: string; label: string; diasTrabalho?: string[] };

type ServicoOption = {
  id: string;
  nome: string;
  duracaoMinutos: number;
  preco: string;
};

type AgendaViewProps = {
  tenantSlug: string;
  basePath?: string;
  nicho?: string | null;
  profissionais: Option[];
  servicos: ServicoOption[];
  calendarioConfig: AgendaCalendarioConfig;
  whatsappTemplates: WhatsAppTemplatesConfig;
  duracaoMaximaMinutos: number;
  isPetshop?: boolean;
  subSegmento?: string | null;
  insights?: ReactNode;
};

export function AgendaView({
  tenantSlug,
  basePath = "",
  nicho = null,
  profissionais,
  servicos,
  calendarioConfig,
  whatsappTemplates,
  duracaoMaximaMinutos,
  isPetshop = false,
  subSegmento = null,
  insights,
}: AgendaViewProps) {
  const today = new Date();
  const todayKey = toDateKeyBR(today);
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth() + 1);
  const [selectedDateKey, setSelectedDateKey] = useState(todayKey);
  const [profissionalFiltroId, setProfissionalFiltroId] = useState("");
  const [resumoMes, setResumoMes] = useState({
    agendamentosPorDia: {} as Record<string, number>,
    diasComBloqueio: [] as string[],
    feriados: [] as Array<{ dateKey: string; nome: string }>,
  });
  const [agendamentosDia, setAgendamentosDia] = useState<AgendaDiaItem[]>([]);
  const [gaveta, setGaveta] = useState<{ modo: GavetaModo; prefill: GavetaPrefill } | null>(
    null,
  );
  const [folha, setFolha] = useState<"bloquear" | "folga" | null>(null);
  const dadosGaveta: GavetaDados = {
    profissionais: profissionais.map((p) => ({
      value: p.value,
      label: p.label,
      diasTrabalho: p.diasTrabalho ?? [],
    })),
    servicos,
    servicosEstadia: [],
    calendarioConfig,
    duracaoMaximaMinutos,
    isPetshop,
    nicho,
    subSegmento,
    whatsappTemplates,
  };
  const [loadingMes, startLoadMes] = useTransition();
  const [loadingDia, startLoadDia] = useTransition();

  const loadMes = useCallback(() => {
    startLoadMes(async () => {
      const resumo = await buscarResumoMes(
        tenantSlug,
        year,
        month,
        profissionalFiltroId || undefined,
      );
      setResumoMes(resumo);
    });
  }, [tenantSlug, year, month, profissionalFiltroId]);

  const loadDia = useCallback(() => {
    startLoadDia(async () => {
      const items = await buscarAgendamentosDia(
        tenantSlug,
        selectedDateKey,
        profissionalFiltroId || undefined,
      );
      setAgendamentosDia(items);
    });
  }, [tenantSlug, selectedDateKey, profissionalFiltroId]);

  useEffect(() => {
    loadMes();
  }, [loadMes]);

  useEffect(() => {
    loadDia();
  }, [loadDia]);

  const handleRefresh = useCallback(() => {
    loadMes();
    loadDia();
  }, [loadMes, loadDia]);

  const fecharGaveta = useCallback(() => setGaveta(null), []);

  function handleChangeMonth(nextYear: number, nextMonth: number) {
    setYear(nextYear);
    setMonth(nextMonth);
  }

  function handleSelectDate(dateKey: string) {
    if (!isDateKeyViewable(dateKey, calendarioConfig, todayKey)) {
      return;
    }
    setSelectedDateKey(dateKey);
  }

  const podeCriarAgendamento = !isDateKeyPast(selectedDateKey, todayKey);

  function handleNovoAgendamento() {
    if (!podeCriarAgendamento) {
      toast.error("Não é possível agendar em datas passadas.");
      return;
    }

    const proximaData = getProximaDataSelecionavel(
      selectedDateKey,
      calendarioConfig,
      todayKey,
    );
    if (proximaData !== selectedDateKey) {
      setSelectedDateKey(proximaData);
    }
    setGaveta({
      modo: "novo",
      prefill: { dateKey: proximaData, profissionalId: profissionalFiltroId || undefined },
    });
  }

  function handleEditar(agendamento: AgendaDiaItem) {
    setGaveta({
      modo: "editar",
      prefill: {
        agendamento: {
          id: agendamento.id,
          clienteNome: agendamento.pet?.nome
            ? `${agendamento.pet.nome} · ${agendamento.clienteNome}`
            : agendamento.clienteNome,
          servicoNome: agendamento.servicoNome,
          profissionalId: agendamento.profissionalId,
          profissionalNome: agendamento.profissionalNome,
          servicoIds: agendamento.servicoIds?.length
            ? agendamento.servicoIds
            : agendamento.servicoId
              ? [agendamento.servicoId]
              : [],
          dateKey: agendamento.dateKey,
          horaInicio: agendamento.horaInicio,
        },
      },
    });
  }

  return (
    <>
      <PageHeader
        title="Agenda"
        description="Visualize agendamentos, crie novos horários e gerencie bloqueios da equipe."
        actions={
          <>
            <Button type="button" variant="secondary" onClick={() => setFolha("bloquear")}>
              <Ban className="mr-2 h-4 w-4" />
              Bloquear horário
            </Button>
            {/* Visível também no celular: feriado não pode ficar escondido no menu. */}
            <Button type="button" variant="secondary" onClick={() => setFolha("folga")}>
              <CalendarOff className="mr-2 h-4 w-4" />
              Folga ou feriado
            </Button>
            <RowMenu
              label="Mais opções da agenda"
              itens={[
                {
                  label: "Horário de funcionamento",
                  href: resolveTenantHref(basePath, "/configuracoes?tab=horario"),
                },
              ]}
            />
            <Button
              type="button"
              onClick={handleNovoAgendamento}
              aria-disabled={!podeCriarAgendamento}
              className={!podeCriarAgendamento ? "pointer-events-auto opacity-50" : undefined}
            >
              <Plus className="mr-2 h-4 w-4" />
              Novo agendamento
            </Button>
          </>
        }
        tabs={
          profissionais.length > 1 ? (
            <div role="tablist" aria-label="Filtrar por profissional" className="painel-abas">
              <button
                type="button"
                role="tab"
                aria-selected={profissionalFiltroId === ""}
                className="painel-aba"
                onClick={() => setProfissionalFiltroId("")}
              >
                Todos
              </button>
              {profissionais.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  role="tab"
                  aria-selected={profissionalFiltroId === item.value}
                  className="painel-aba"
                  onClick={() => setProfissionalFiltroId(item.value)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          ) : null
        }
      />

      {insights ? <div className="mb-6">{insights}</div> : null}

      <div className="grid min-w-0 gap-6 xl:grid-cols-12 xl:items-start">
        <div className={cn("min-w-0 xl:col-span-4", loadingMes && "opacity-60")}>
          <AgendaCalendar
            year={year}
            month={month}
            selectedDateKey={selectedDateKey}
            agendamentosPorDia={resumoMes.agendamentosPorDia}
            diasComBloqueio={resumoMes.diasComBloqueio}
            feriados={resumoMes.feriados}
            calendarioConfig={calendarioConfig}
            onSelectDate={handleSelectDate}
            onChangeMonth={handleChangeMonth}
          />
        </div>

        <div className="min-w-0 xl:col-span-8">
          <AgendaDayList
            tenantSlug={tenantSlug}
            dateLabel={formatarDataCurta(selectedDateKey)}
            agendamentos={agendamentosDia}
            whatsappTemplates={whatsappTemplates}
            onEditar={handleEditar}
            onNovoAgendamento={handleNovoAgendamento}
            podeCriarAgendamento={podeCriarAgendamento}
            onRefresh={handleRefresh}
            loading={loadingDia}
            atendimentosHref={resolveTenantHref(basePath, "/atendimentos")}
          />
        </div>
      </div>

      {gaveta ? (
        <AgendamentoGaveta
          tenantSlug={tenantSlug}
          modo={gaveta.modo}
          prefill={gaveta.prefill}
          dados={dadosGaveta}
          onClose={fecharGaveta}
          onSuccess={handleRefresh}
        />
      ) : null}

      {folha === "bloquear" ? (
        <BloquearHorarioFolha
          tenantSlug={tenantSlug}
          dateKey={selectedDateKey}
          profissionais={profissionais}
          profissionalInicial={profissionalFiltroId}
          onClose={() => setFolha(null)}
          onFeito={handleRefresh}
        />
      ) : null}

      {folha === "folga" ? (
        <FolgaFolha
          tenantSlug={tenantSlug}
          profissionais={profissionais}
          onClose={() => setFolha(null)}
          onFeito={handleRefresh}
        />
      ) : null}
    </>
  );
}
