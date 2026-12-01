"use client";

import type { ReactNode } from "react";
import { PainelWeatherIcon } from "@/components/tenant/painel-weather-icon";
import type { PainelClima } from "@/lib/painel-clima";
import {
  PAINEL_TIMEZONE,
  getSaudacaoPorHorario,
  isDiaPorHorarioLocal,
} from "@/lib/painel-greeting";
import { useState } from "react";

/** "Terça, 29 de setembro" no fuso do painel. */
function dataPorExtenso(date = new Date()): string {
  const partes = new Intl.DateTimeFormat("pt-BR", {
    timeZone: PAINEL_TIMEZONE,
    weekday: "long",
    day: "numeric",
    month: "long",
  }).formatToParts(date);
  const valor = (tipo: string) => partes.find((p) => p.type === tipo)?.value ?? "";
  const semana = valor("weekday").replace(/-feira$/, "");
  return `${semana.charAt(0).toUpperCase()}${semana.slice(1)}, ${valor("day")} de ${valor("month")}`;
}

/** Topo do card principal do dashboard: saudação, data e clima (se houver). */
/**
 * Cabeçalho do Dashboard: a mesma faixa branca do PageHeader, com a saudação,
 * o clima e a ação principal da tela à direita.
 */
export function SaudacaoTopo({
  nome,
  clima,
  acoes,
}: {
  nome: string;
  clima: PainelClima;
  acoes?: ReactNode;
}) {
  const [agora] = useState(() => ({
    saudacao: getSaudacaoPorHorario(),
    data: dataPorExtenso(),
    dia: isDiaPorHorarioLocal(),
  }));

  return (
    <header className="page-header-faixa relative isolate -mx-4 -mt-4 mb-6 flex flex-col gap-4 px-4 pb-6 pt-6 sm:flex-row sm:items-start sm:justify-between md:-mx-8 md:-mt-8 md:px-8 md:pt-8">
      <div className="min-w-0">
        <h1 className="truncate font-display text-[28px] font-bold leading-tight tracking-tight text-foreground">
          {agora.saudacao}
          {nome ? `, ${nome}` : ""}
        </h1>
        <p className="mt-0.5 text-sm text-aco">{agora.data}</p>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-4">
      {clima.kind === "loaded" ? (
        <div
          className="flex shrink-0 items-center gap-2 text-foreground"
          aria-label={`Temperatura atual: ${clima.temperatura} graus Celsius`}
        >
          <PainelWeatherIcon
            weatherCode={clima.weatherCode}
            isDay={agora.dia}
            className="h-8 w-8"
          />
          <span className="text-xl font-bold tabular-nums">{clima.temperatura}°C</span>
        </div>
      ) : null}
      {acoes}
      </div>
    </header>
  );
}
