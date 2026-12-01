"use client";

import {
  salvarHorarioConfig,
  salvarHorarioFuncionamento,
  type ConfiguracaoActionState,
} from "@/actions/tenant/configuracoes";
import {
  FieldGroupAccordion,
  FieldGroupList,
} from "@/components/tenant/configuracoes-tabs";
import { SaveFormButton } from "@/components/ui/save-form-button";
import { DIAS_SEMANA, DIA_SEMANA_LABELS } from "@/lib/dia-semana";
import type { HorarioConfigData } from "@/lib/horario-config";
import type { DiaSemana } from "@/generated/prisma/client";
import { dateToTimeString } from "@/lib/validations/profissional";
import {
  ANTECEDENCIA_MINIMA_OPCOES,
  DURACAO_MAXIMA_OPCOES,
  INTERVALO_ATENDIMENTO_OPCOES,
  LIMITE_MAXIMO_DIAS_OPCOES,
  TOLERANCIA_ATRASO_OPCOES,
} from "@/lib/validations/horario-config";
import {
  INTERVALO_RETORNO_DIAS_LABELS,
  INTERVALO_RETORNO_DIAS_VALUES,
} from "@/lib/petshop";
import { vocabDe } from "@/lib/nicho-vocabulario";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import { toast } from "sonner";

const initialState: ConfiguracaoActionState = {
  success: false,
  message: "",
};

type HorarioDia = {
  ativo: boolean;
  horaInicio: string;
  horaFim: string;
};

type ConfiguracoesHorarioFormProps = {
  tenantSlug: string;
  horarios: Array<{
    diaSemana: DiaSemana;
    horaInicio: Date;
    horaFim: Date;
  }>;
  horarioConfig: HorarioConfigData;
  isPetshop?: boolean;
  nicho?: string | null;
};

function buildInitialHorarios(
  horarios: ConfiguracoesHorarioFormProps["horarios"],
): Record<DiaSemana, HorarioDia> {
  const map = {} as Record<DiaSemana, HorarioDia>;

  for (const dia of DIAS_SEMANA) {
    const existente = horarios.find((item) => item.diaSemana === dia);
    map[dia] = {
      ativo: Boolean(existente),
      horaInicio: existente ? dateToTimeString(existente.horaInicio) : "09:00",
      horaFim: existente ? dateToTimeString(existente.horaFim) : "19:00",
    };
  }

  return map;
}

const selectClassName =
  "w-full rounded-lg border border-border bg-surface px-3 py-2.5 text-sm text-foreground outline-none focus:border-accent/40 focus:ring-2 focus:ring-accent/10";

function formatIntervaloLabel(minutos: number) {
  return minutos === 0 ? "0min (sem intervalo)" : `${minutos}min`;
}

function formatAntecedenciaLabel(horas: number) {
  return horas === 0 ? "Sem limite" : `${horas}h`;
}

function formatLimiteDiasLabel(dias: number) {
  return dias === 0 ? "Sem limite" : `${dias} dias`;
}

function formatToleranciaLabel(minutos: number) {
  return minutos === 0 ? "Sem tolerância" : `${minutos}min`;
}

function formatDuracaoMaximaLabel(minutos: number) {
  const labels: Record<number, string> = {
    0: "Sem limite",
    30: "30 min",
    60: "1h",
    90: "1h30",
    120: "2h",
    150: "2h30",
    180: "3h",
    240: "4h",
  };
  return labels[minutos] ?? `${minutos} min`;
}

function preposicaoDiaSemana(dia: DiaSemana) {
  return dia === "SAB" || dia === "DOM" ? "no" : "na";
}

function nomeDiaSemana(dia: DiaSemana) {
  return DIA_SEMANA_LABELS[dia].toLowerCase();
}

function RegrasAgendamentoForm({
  tenantSlug,
  horarioConfig,
  isPetshop = false,
}: {
  tenantSlug: string;
  horarioConfig: HorarioConfigData;
  isPetshop?: boolean;
}) {
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(
    salvarHorarioConfig.bind(null, tenantSlug),
    initialState,
  );
  const [dirty, setDirty] = useState(false);
  const [saveTrigger, setSaveTrigger] = useState(0);
  const [horarioAlmocoAtivo, setHorarioAlmocoAtivo] = useState(
    horarioConfig.horarioAlmocoAtivo,
  );
  const [horarioAlmocoInicio, setHorarioAlmocoInicio] = useState(
    horarioConfig.horarioAlmocoInicio ?? "12:00",
  );
  const [horarioAlmocoFim, setHorarioAlmocoFim] = useState(
    horarioConfig.horarioAlmocoFim ?? "13:00",
  );

  useEffect(() => {
    if (!state.message) return;
    if (state.success) {
      toast.success(state.message);
      setSaveTrigger((current) => current + 1);
      setDirty(false);
      router.refresh();
      return;
    }
    toast.error(state.message);
  }, [state, router]);

  function alternarHorarioAlmoco() {
    setHorarioAlmocoAtivo((current) => !current);
    setDirty(true);
  }

  return (
    <form
      action={formAction}
      className="space-y-4"
      onChange={() => setDirty(true)}
    >
      <input
        type="hidden"
        name="horarioAlmocoAtivo"
        value={horarioAlmocoAtivo ? "true" : "false"}
      />

      <div className="space-y-1">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p
              id="horario-almoco-titulo"
              className="text-sm font-medium text-foreground"
            >
              Horário de almoço
            </p>
            <p id="horario-almoco-descricao" className="text-xs text-muted">
              Bloquear horário de almoço
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={horarioAlmocoAtivo}
            aria-labelledby="horario-almoco-titulo"
            aria-describedby="horario-almoco-descricao"
            onClick={alternarHorarioAlmoco}
            className={`relative h-7 w-12 shrink-0 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-luz-servico/40 focus-visible:ring-offset-2 focus-visible:ring-offset-surface ${
              horarioAlmocoAtivo ? "bg-accent" : "bg-concreto/20"
            }`}
          >
            <span
              className={`absolute top-0.5 left-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform ${
                horarioAlmocoAtivo ? "translate-x-5" : "translate-x-0"
              }`}
            />
          </button>
        </div>
        {horarioAlmocoAtivo ? (
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="horarioAlmocoInicio" className="text-sm text-foreground">
                Início do horário de almoço
              </label>
              <input
                id="horarioAlmocoInicio"
                name="horarioAlmocoInicio"
                type="time"
                value={horarioAlmocoInicio}
                onChange={(event) => setHorarioAlmocoInicio(event.target.value)}
                className={selectClassName}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="horarioAlmocoFim" className="text-sm text-foreground">
                Fim do horário de almoço
              </label>
              <input
                id="horarioAlmocoFim"
                name="horarioAlmocoFim"
                type="time"
                value={horarioAlmocoFim}
                onChange={(event) => setHorarioAlmocoFim(event.target.value)}
                className={selectClassName}
              />
            </div>
          </div>
        ) : (
          <>
            <input type="hidden" name="horarioAlmocoInicio" value="" />
            <input type="hidden" name="horarioAlmocoFim" value="" />
          </>
        )}
        <p className="text-xs text-muted">
          Este período será bloqueado para todos os profissionais
        </p>
        {state.fieldErrors?.horarioAlmocoInicio?.[0] ? (
          <p className="text-xs text-error">{state.fieldErrors.horarioAlmocoInicio[0]}</p>
        ) : null}
        {state.fieldErrors?.horarioAlmocoFim?.[0] ? (
          <p className="text-xs text-error">{state.fieldErrors.horarioAlmocoFim[0]}</p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <label htmlFor="intervaloEntreAtendimentos" className="text-sm font-medium text-foreground">
          Intervalo entre atendimentos
        </label>
        <select
          id="intervaloEntreAtendimentos"
          name="intervaloEntreAtendimentos"
          defaultValue={horarioConfig.intervaloEntreAtendimentos}
          className={selectClassName}
        >
          {INTERVALO_ATENDIMENTO_OPCOES.map((minutos) => (
            <option key={minutos} value={minutos}>
              {formatIntervaloLabel(minutos)}
            </option>
          ))}
        </select>
        <p className="text-xs text-muted">
          Tempo de descanso entre um cliente e outro
        </p>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="antecedenciaMinimaHoras" className="text-sm font-medium text-foreground">
          Antecedência mínima
        </label>
        <select
          id="antecedenciaMinimaHoras"
          name="antecedenciaMinimaHoras"
          defaultValue={horarioConfig.antecedenciaMinimaHoras}
          className={selectClassName}
        >
          {ANTECEDENCIA_MINIMA_OPCOES.map((horas) => (
            <option key={horas} value={horas}>
              {formatAntecedenciaLabel(horas)}
            </option>
          ))}
        </select>
        <p className="text-xs text-muted">
          Clientes não podem agendar com menos de X horas de antecedência
        </p>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="limiteMaximoDias" className="text-sm font-medium text-foreground">
          Limite máximo para agendar
        </label>
        <select
          id="limiteMaximoDias"
          name="limiteMaximoDias"
          defaultValue={horarioConfig.limiteMaximoDias}
          className={selectClassName}
        >
          {LIMITE_MAXIMO_DIAS_OPCOES.map((dias) => (
            <option key={dias} value={dias}>
              {formatLimiteDiasLabel(dias)}
            </option>
          ))}
        </select>
        <p className="text-xs text-muted">
          Clientes não podem agendar com mais de X dias de antecedência
        </p>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="toleranciaAtrasoMinutos" className="text-sm font-medium text-foreground">
          Tolerância de atraso
        </label>
        <select
          id="toleranciaAtrasoMinutos"
          name="toleranciaAtrasoMinutos"
          defaultValue={horarioConfig.toleranciaAtrasoMinutos}
          className={selectClassName}
        >
          {TOLERANCIA_ATRASO_OPCOES.map((minutos) => (
            <option key={minutos} value={minutos}>
              {formatToleranciaLabel(minutos)}
            </option>
          ))}
        </select>
        <p className="text-xs text-muted">
          Tempo que o sistema aguarda antes de marcar cliente como faltou
        </p>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="duracaoMaximaMinutos" className="text-sm font-medium text-foreground">
          Duração máxima por atendimento
        </label>
        <select
          id="duracaoMaximaMinutos"
          name="duracaoMaximaMinutos"
          defaultValue={horarioConfig.duracaoMaximaMinutos}
          className={selectClassName}
        >
          {DURACAO_MAXIMA_OPCOES.map((minutos) => (
            <option key={minutos} value={minutos}>
              {formatDuracaoMaximaLabel(minutos)}
            </option>
          ))}
        </select>
        <p className="text-xs text-muted">
          Limite total de duração quando o cliente seleciona múltiplos serviços.
        </p>
      </div>

      {isPetshop ? (
        <div className="space-y-1.5">
          <label htmlFor="intervaloRetornoDias" className="text-sm font-medium text-foreground">
            Intervalo de retorno (banho/tosa)
          </label>
          <select
            id="intervaloRetornoDias"
            name="intervaloRetornoDias"
            defaultValue={horarioConfig.intervaloRetornoDias}
            className={selectClassName}
          >
            {INTERVALO_RETORNO_DIAS_VALUES.map((dias) => (
              <option key={dias} value={dias}>
                {INTERVALO_RETORNO_DIAS_LABELS[dias]}
              </option>
            ))}
          </select>
          <p className="text-xs text-muted">
            Usado para sugerir o próximo banho após o atendimento.
          </p>
        </div>
      ) : null}

      <SaveFormButton
        isPending={isPending}
        isDirty={dirty}
        saveTrigger={saveTrigger}
        idleLabel="Salvar regras"
      />
    </form>
  );
}

export function ConfiguracoesHorarioForm({
  tenantSlug,
  horarios,
  horarioConfig,
  isPetshop = false,
  nicho = null,
}: ConfiguracoesHorarioFormProps) {
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(
    salvarHorarioFuncionamento.bind(null, tenantSlug),
    initialState,
  );
  const [dirty, setDirty] = useState(false);
  const [saveTrigger, setSaveTrigger] = useState(0);
  const [horariosState, setHorariosState] = useState<Record<DiaSemana, HorarioDia>>(
    () => buildInitialHorarios(horarios),
  );
  const [accordionAberto, setAccordionAberto] = useState<string | null>("horario-funcionamento");

  useEffect(() => {
    if (!state.message) return;
    if (state.success) {
      toast.success(state.message);
      setSaveTrigger((current) => current + 1);
      setDirty(false);
      router.refresh();
      return;
    }
    toast.error(state.message);
  }, [state, router]);

  function toggleDia(dia: DiaSemana) {
    setDirty(true);
    setHorariosState((current) => ({
      ...current,
      [dia]: { ...current[dia], ativo: !current[dia].ativo },
    }));
  }

  function updateHorario(
    dia: DiaSemana,
    field: "horaInicio" | "horaFim",
    value: string,
  ) {
    setDirty(true);
    setHorariosState((current) => ({
      ...current,
      [dia]: { ...current[dia], [field]: value },
    }));
  }

  return (
    <div className="space-y-6">
      <FieldGroupList
        openId={accordionAberto}
        onToggle={(id) =>
          setAccordionAberto((current) => (current === id ? null : id))
        }
      >
        <FieldGroupAccordion
          id="horario-funcionamento"
          title="Horário de funcionamento"
          isFirst
        >
          <form
            action={formAction}
            className="space-y-4"
            onChange={() => setDirty(true)}
          >
            <p className="text-sm text-muted">
              Define o horário geral {vocabDe(nicho ?? (isPetshop ? "PETSHOP" : "BARBEARIA")).negocioPrep} na
              one-page pública e limita a criação de agendamentos fora desse período.
            </p>

            <div className="space-y-3 rounded-2xl bg-background p-4 shadow-card">
              {DIAS_SEMANA.map((dia) => (
                <div
                  key={dia}
                  className="flex flex-col gap-3 border-b border-border pb-3 last:border-b-0 last:pb-0 sm:flex-row sm:items-center"
                >
                  <label className="flex min-w-40 items-center gap-2 text-sm text-foreground">
                    <input
                      type="checkbox"
                      name={`horario_${dia}_ativo`}
                      checked={horariosState[dia].ativo}
                      onChange={() => toggleDia(dia)}
                      className="h-4 w-4 rounded border-border accent-accent"
                    />
                    {DIA_SEMANA_LABELS[dia]}
                  </label>

                  {horariosState[dia].ativo ? (
                    <div className="flex flex-1 items-center gap-3">
                      <input
                        id={`horario-${dia}-inicio`}
                        type="time"
                        name={`horario_${dia}_inicio`}
                        value={horariosState[dia].horaInicio}
                        onChange={(event) =>
                          updateHorario(dia, "horaInicio", event.target.value)
                        }
                        aria-label={`Início do atendimento ${preposicaoDiaSemana(dia)} ${nomeDiaSemana(dia)}`}
                        className={selectClassName}
                      />
                      <span className="text-sm text-muted" aria-hidden>
                        até
                      </span>
                      <input
                        id={`horario-${dia}-fim`}
                        type="time"
                        name={`horario_${dia}_fim`}
                        value={horariosState[dia].horaFim}
                        onChange={(event) =>
                          updateHorario(dia, "horaFim", event.target.value)
                        }
                        aria-label={`Fim do atendimento ${preposicaoDiaSemana(dia)} ${nomeDiaSemana(dia)}`}
                        className={selectClassName}
                      />
                    </div>
                  ) : null}
                </div>
              ))}
            </div>

            <SaveFormButton
              isPending={isPending}
              isDirty={dirty}
              saveTrigger={saveTrigger}
              idleLabel="Salvar horário"
            />
          </form>
        </FieldGroupAccordion>

        <FieldGroupAccordion
          id="horario-regras"
          title="Regras de agendamento"
          isLast
        >
          <RegrasAgendamentoForm
            tenantSlug={tenantSlug}
            horarioConfig={horarioConfig}
            isPetshop={isPetshop}
          />
        </FieldGroupAccordion>
      </FieldGroupList>
    </div>
  );
}
