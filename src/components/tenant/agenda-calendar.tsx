"use client";

import { useMemo } from "react";
import { cn } from "@/lib/cn";
import {
  addMonths,
  formatarMesAno,
  getMonthGrid,
  parseDateKey,
  toDateKeyBR,
} from "@/lib/agenda-date";
import {
  getAgendaDateState,
  getDateStateTooltip,
  isDateKeySelectable,
  isDateKeyViewable,
  type AgendaCalendarioConfig,
} from "@/lib/agenda-calendario";
import { ChevronLeft, ChevronRight } from "lucide-react";

type FeriadoResumo = {
  dateKey: string;
  nome: string;
};

type AgendaCalendarProps = {
  year: number;
  month: number;
  selectedDateKey: string;
  agendamentosPorDia: Record<string, number>;
  diasComBloqueio: string[];
  feriados: FeriadoResumo[];
  calendarioConfig: AgendaCalendarioConfig;
  onSelectDate: (dateKey: string) => void;
  onChangeMonth: (year: number, month: number) => void;
  compact?: boolean;
  minDateKey?: string;
  /** view: navegação (permite dias passados); book: criação/remarcação */
  selectionMode?: "view" | "book";
};

const WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

const LEGEND_STATE_ITEMS = [
  { label: "Feriado", color: "var(--luz-servico)" },
  { label: "Bloqueio", color: "var(--error)" },
  { label: "Fechado", color: "var(--aco)" },
] as const;

export function AgendaCalendar({
  year,
  month,
  selectedDateKey,
  agendamentosPorDia,
  diasComBloqueio,
  feriados,
  calendarioConfig,
  onSelectDate,
  onChangeMonth,
  compact = false,
  minDateKey,
  selectionMode = "view",
}: AgendaCalendarProps) {
  const cells = getMonthGrid(year, month);
  const bloqueioSet = new Set(diasComBloqueio);
  const feriadoMap = new Map(feriados.map((f) => [f.dateKey, f.nome]));
  const todayKey = toDateKeyBR(new Date());
  const totalAgendamentosMes = useMemo(
    () => Object.values(agendamentosPorDia).reduce((acc, count) => acc + count, 0),
    [agendamentosPorDia],
  );

  function handlePrevMonth() {
    const next = addMonths(year, month, -1);
    onChangeMonth(next.year, next.month);
  }

  function handleNextMonth() {
    const next = addMonths(year, month, 1);
    onChangeMonth(next.year, next.month);
  }

  function handleSelect(dateKey: string) {
    const canSelect =
      selectionMode === "book"
        ? isDateKeySelectable(dateKey, calendarioConfig, todayKey) &&
          !(minDateKey && dateKey < minDateKey)
        : isDateKeyViewable(dateKey, calendarioConfig, todayKey, minDateKey);

    if (!canSelect) {
      return;
    }

    onSelectDate(dateKey);
  }

  return (
    <div
      className={cn(
        "agenda-calendar",
        compact ? "p-4" : "p-5",
      )}
    >
      <div className="mb-4 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={handlePrevMonth}
          className="flex h-9 w-9 items-center justify-center rounded-xl text-muted transition-colors hover:bg-foreground/5 hover:text-foreground"
          aria-label="Mês anterior"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <h3 className="font-display text-base font-semibold text-foreground">
          {formatarMesAno(year, month)}
        </h3>
        <button
          type="button"
          onClick={handleNextMonth}
          className="flex h-9 w-9 items-center justify-center rounded-xl text-muted transition-colors hover:bg-foreground/5 hover:text-foreground"
          aria-label="Próximo mês"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      <div className={cn("mb-3 grid grid-cols-7", compact ? "gap-1" : "gap-2")}>
        {WEEKDAYS.map((day) => (
          <div
            key={day}
            className="py-1.5 text-center text-base font-medium uppercase tracking-wide text-muted"
          >
            {day}
          </div>
        ))}
      </div>

      <div className={cn("grid grid-cols-7", compact ? "gap-1.5" : "gap-2")}>
        {cells.map((dateKey, index) => {
          if (!dateKey) {
            return (
              <div
                key={`empty-${index}`}
                className={cn(compact ? "h-9" : "aspect-square min-h-[3rem]")}
              />
            );
          }

          const count = agendamentosPorDia[dateKey] ?? 0;
          const isBlocked = bloqueioSet.has(dateKey);
          const feriado = feriadoMap.get(dateKey);
          const isSelected = dateKey === selectedDateKey;
          const isToday = dateKey === todayKey;
          const dayNumber = parseDateKey(dateKey).getDate();
          const dateState = getAgendaDateState(dateKey, calendarioConfig, todayKey);
          const isDisabled =
            selectionMode === "book"
              ? dateState !== "available" ||
                (minDateKey ? dateKey < minDateKey : false)
              : !isDateKeyViewable(
                  dateKey,
                  calendarioConfig,
                  todayKey,
                  minDateKey,
                );
          const tooltip =
            getDateStateTooltip(dateState) ??
            feriado ??
            (isBlocked ? "Bloqueio na agenda" : undefined);

          return (
            <button
              key={dateKey}
              type="button"
              title={tooltip}
              disabled={isDisabled}
              onClick={() => handleSelect(dateKey)}
              className={cn(
                "flex min-w-0 p-1",
                compact ? "h-9" : "aspect-square min-h-[3rem]",
                isDisabled && "cursor-not-allowed opacity-45 pointer-events-none",
              )}
            >
              <span
                className={cn(
                  "flex min-h-0 w-full flex-1 flex-col items-center justify-center rounded-lg text-base transition-[background-color,box-shadow,color]",
                  isSelected
                    ? "bg-accent/12 font-semibold text-foreground ring-2 ring-inset ring-accent/40"
                    : feriado
                      ? "bg-luz-servico/10 text-luz-servico hover:bg-luz-servico/15"
                      : isBlocked
                        ? "bg-aco/10 text-aco hover:bg-aco/15"
                        : "text-concreto hover:bg-concreto/[0.05]",
                  isToday && !isSelected && "ring-1 ring-inset ring-accent/30",
                  dateState === "closed" &&
                    !isSelected &&
                    "bg-[repeating-linear-gradient(-45deg,transparent,transparent_3px,color-mix(in_srgb,var(--aco)_18%,transparent)_3px,color-mix(in_srgb,var(--aco)_18%,transparent)_6px)]",
                )}
              >
                <span className={cn("font-semibold", isSelected && "text-foreground")}>
                  {dayNumber}
                </span>
                {count > 0 ? (
                  <span
                    className={cn(
                      "mt-0.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full px-0.5 text-[9px] font-semibold tabular-nums",
                      isSelected
                        ? "bg-foreground/10 text-foreground"
                        : "bg-accent/10 text-muted",
                    )}
                  >
                    {count}
                  </span>
                ) : null}
              </span>
            </button>
          );
        })}
      </div>

      {!compact ? (
        <div className="mt-4 space-y-1.5 text-base text-muted">
          <div className="flex flex-wrap items-center gap-x-1 gap-y-0.5">
            {LEGEND_STATE_ITEMS.map((item, index) => (
              <span key={item.label} className="inline-flex items-center">
                {index > 0 ? (
                  <span className="mx-1.5 text-border" aria-hidden>
                    /
                  </span>
                ) : null}
                <span className="inline-flex items-center gap-1.5 text-foreground">
                  <span
                    className="shrink-0 rounded-full"
                    style={{
                      width: 8,
                      height: 8,
                      backgroundColor: item.color,
                    }}
                    aria-hidden
                  />
                  {item.label}
                </span>
              </span>
            ))}
          </div>
          <div className="flex items-center gap-1.5 text-foreground">
            <span
              className="flex h-4 min-w-4 shrink-0 items-center justify-center rounded-full px-0.5 text-[9px] font-bold tabular-nums"
              style={{
                background:
                  "color-mix(in srgb, var(--agenda-status-confirmado) 18%, transparent)",
                color: "var(--agenda-status-confirmado)",
              }}
              aria-hidden
            >
              {totalAgendamentosMes > 99 ? "99+" : totalAgendamentosMes}
            </span>
            <span>
              {totalAgendamentosMes === 1 ? "Agendamento" : "Agendamentos"}
            </span>
          </div>
        </div>
      ) : null}
    </div>
  );
}
