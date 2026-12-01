"use client";

import { cancelarReserva, fazerCheckout } from "@/actions/tenant/hospedagem";
import { CheckinFolha } from "@/components/tenant/hospedagem/hospedagem-cliente";
import { FolgaFolha } from "@/components/tenant/agenda-bloqueios";
import { FolhaCurta } from "@/components/tenant/agendamento-acoes";
import {
  AgendamentoGaveta,
  type GavetaPrefill,
} from "@/components/tenant/agendamento-gaveta";
import { formatarDataCurta } from "@/lib/agenda-date";
import {
  addDaysToDateKey,
  barSpan,
  eachDateKey,
  formatarDiaColuna,
  occupiesDay,
} from "@/lib/hotel-gantt";
import { DEFAULT_MAX_VAGAS } from "@/lib/petshop-status-operacional";
import { cn } from "@/lib/cn";
import { RowMenu } from "@/components/ui/row-menu";
import { Lock, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

export type ReservaHotelItem = {
  id: string;
  petNome: string;
  tutorNome: string;
  servicoNome: string;
  dataEntrada: string;
  dataSaida: string;
  statusLabel: string;
  tipo: "HOSPEDAGEM" | "CRECHE";
  hospedado: boolean;
  saiu: boolean;
};

type AgendaReservasBoardProps = {
  tenantSlug: string;
  reservas: ReservaHotelItem[];
  maxVagas?: number;
  hojeKey: string;
  profissionais: Array<{ value: string; label: string }>;
  horarioHref?: string;
};

/** Botões do cabeçalho do hotel: "Nova reserva" e "Fechar datas" (sem vagas). */
export function HotelAcoesCabecalho({
  tenantSlug,
  profissionais,
  horarioHref,
}: {
  tenantSlug: string;
  profissionais: Array<{ value: string; label: string }>;
  /** "⋯ > Horário de funcionamento", como na Agenda dos outros nichos. */
  horarioHref?: string;
}) {
  const router = useRouter();
  const [gaveta, setGaveta] = useState(false);
  const [fechar, setFechar] = useState(false);
  return (
    <>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setFechar(true)}
          className="inline-flex h-11 items-center gap-2 rounded-xl border border-concreto/15 px-4 text-sm font-semibold text-foreground hover:border-concreto/30"
        >
          <Lock className="size-4" aria-hidden />
          Fechar datas
        </button>
        <button
          type="button"
          onClick={() => setGaveta(true)}
          className="plataforma-btn-coral h-11 gap-2 px-5"
        >
          <Plus className="size-4" aria-hidden />
          Nova reserva
        </button>
        {horarioHref ? (
          <RowMenu
            label="Mais opções da agenda"
            itens={[{ label: "Horário de funcionamento", href: horarioHref }]}
          />
        ) : null}
      </div>
      {gaveta ? (
        <AgendamentoGaveta tenantSlug={tenantSlug} modo="reserva" onClose={() => setGaveta(false)} />
      ) : null}
      {fechar ? (
        <FolgaFolha
          tenantSlug={tenantSlug}
          profissionais={profissionais}
          titulo="Fechar datas"
          textoTodos="Fechar pra toda a equipe"
          onClose={() => setFechar(false)}
          onFeito={() => router.refresh()}
        />
      ) : null}
    </>
  );
}

function ReservaDetalhe({
  tenantSlug,
  reserva,
  onClose,
  onRemarcar,
}: {
  tenantSlug: string;
  reserva: ReservaHotelItem;
  onClose: () => void;
  onRemarcar: () => void;
}) {
  const router = useRouter();
  const [pendente, start] = useTransition();
  const [confirmar, setConfirmar] = useState(false);
  const [checkin, setCheckin] = useState(false);
  const creche = reserva.tipo === "CRECHE";

  if (checkin) {
    return (
      <CheckinFolha
        tenantSlug={tenantSlug}
        id={reserva.id}
        creche={creche}
        onClose={onClose}
        onFeito={() => router.refresh()}
      />
    );
  }

  function rodar(acao: () => Promise<{ success: boolean; message: string }>) {
    start(async () => {
      const r = await acao();
      if (r.success) toast.success(r.message);
      else toast.error(r.message);
      router.refresh();
      onClose();
    });
  }

  return (
    <FolhaCurta
      titulo={reserva.petNome}
      descricao={`Tutor: ${reserva.tutorNome} · ${reserva.servicoNome}`}
      onClose={onClose}
      rotulo="reserva"
      rodape={
        confirmar ? (
          <div className="space-y-2">
            <p className="text-sm text-foreground">
              Cancelar a reserva de {reserva.petNome}? A vaga é liberada.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmar(false)}
                className="h-11 flex-1 rounded-xl border border-concreto/12 text-sm font-semibold"
              >
                Voltar
              </button>
              <button
                type="button"
                disabled={pendente}
                onClick={() => rodar(() => cancelarReserva(tenantSlug, reserva.id))}
                className="h-11 flex-1 rounded-xl bg-error text-sm font-semibold text-white disabled:opacity-50"
              >
                Cancelar reserva
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {!reserva.hospedado ? (
              <button
                type="button"
                onClick={onRemarcar}
                className="h-11 rounded-xl border border-concreto/12 text-sm font-semibold"
              >
                Remarcar
              </button>
            ) : null}
            {!reserva.hospedado ? (
              <button
                type="button"
                onClick={() => setConfirmar(true)}
                className="h-11 rounded-xl border border-concreto/12 text-sm font-semibold text-error"
              >
                Cancelar
              </button>
            ) : null}
            {!reserva.hospedado ? (
              <button
                type="button"
                disabled={pendente}
                onClick={() => setCheckin(true)}
                className="plataforma-btn-coral col-span-2 h-11"
              >
                {creche ? "Registrar entrada" : "Fazer check-in"}
              </button>
            ) : !reserva.saiu ? (
              <button
                type="button"
                disabled={pendente}
                onClick={() => rodar(() => fazerCheckout(tenantSlug, reserva.id))}
                className="plataforma-btn-coral col-span-2 h-11"
              >
                {creche ? "Registrar saída" : "Fazer check-out"}
              </button>
            ) : (
              <p className="col-span-2 text-center text-sm text-aco">Estadia encerrada.</p>
            )}
          </div>
        )
      }
    >
      <dl className="grid grid-cols-2 gap-3 text-sm">
        <div>
          <dt className="text-aco">{creche ? "Dia" : "Check-in"}</dt>
          <dd className="font-semibold capitalize text-foreground">{formatarDataCurta(reserva.dataEntrada)}</dd>
        </div>
        {!creche ? (
          <div>
            <dt className="text-aco">Check-out</dt>
            <dd className="font-semibold capitalize text-foreground">{formatarDataCurta(reserva.dataSaida)}</dd>
          </div>
        ) : null}
        <div>
          <dt className="text-aco">Situação</dt>
          <dd className="font-semibold text-foreground">{reserva.statusLabel}</dd>
        </div>
      </dl>
    </FolhaCurta>
  );
}

/**
 * Quadro de estadias (hotel/creche): dia vazio abre a reserva naquele dia;
 * a barra abre o detalhe com Remarcar, Cancelar e Check-in/Check-out.
 */
export function AgendaReservasBoard({
  tenantSlug,
  reservas,
  maxVagas = DEFAULT_MAX_VAGAS,
  hojeKey,
  profissionais,
  horarioHref,
}: AgendaReservasBoardProps) {
  const [gaveta, setGaveta] = useState<GavetaPrefill | null>(null);
  const [aberta, setAberta] = useState<ReservaHotelItem | null>(null);
  // Creche ocupa o próprio dia: no quadro ela vira uma barra de 1 dia.
  const itens = reservas.map((r) =>
    r.dataSaida <= r.dataEntrada ? { ...r, dataSaidaQuadro: addDaysToDateKey(r.dataEntrada, 1) } : { ...r, dataSaidaQuadro: r.dataSaida },
  );
  const fimMinimo = addDaysToDateKey(hojeKey, 13);
  const saidas = itens.map((item) => item.dataSaidaQuadro);
  const endKey = [fimMinimo, ...saidas].sort()[saidas.length];
  const days = eachDateKey(hojeKey, endKey).slice(0, 21);
  const ocupacaoPorDia = days.map(
    (day) => itens.filter((item) => occupiesDay(item.dataEntrada, item.dataSaidaQuadro, day)).length,
  );
  const hospedadosHoje = ocupacaoPorDia[0] ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl text-concreto">Reservas</h1>
          <p className="mt-1 text-base text-aco">
            Ocupação hoje: {hospedadosHoje}/{maxVagas}. Toque num dia pra reservar ou numa barra pra ver a estadia.
          </p>
        </div>
        <HotelAcoesCabecalho
          tenantSlug={tenantSlug}
          profissionais={profissionais}
          horarioHref={horarioHref}
        />
      </div>

      <div className="overflow-x-auto rounded-2xl border border-concreto/10 bg-surface">
        <div
          className="min-w-[720px] p-4"
          style={{
            display: "grid",
            gridTemplateColumns: `160px repeat(${days.length}, minmax(44px, 1fr))`,
            gap: "4px",
          }}
        >
          <div />
          {days.map((day, index) => {
            const lotado = ocupacaoPorDia[index] >= maxVagas;
            return (
              <button
                key={day}
                type="button"
                disabled={lotado}
                onClick={() => setGaveta({ dateKey: day })}
                aria-label={`Nova reserva com entrada ${formatarDataCurta(day)}`}
                className="rounded-lg py-1 text-center transition-colors hover:bg-luz-servico/10 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <p
                  className={cn(
                    "text-[11px] font-medium capitalize",
                    day === hojeKey ? "text-luz-servico" : "text-aco",
                  )}
                >
                  {formatarDiaColuna(day)}
                </p>
                <p className="mt-0.5 text-[10px] text-aco">
                  {ocupacaoPorDia[index]}/{maxVagas}
                </p>
              </button>
            );
          })}

          {itens.length === 0 ? (
            <p className="py-6 text-sm text-aco" style={{ gridColumn: `span ${days.length + 1}` }}>
              Nenhuma reserva nestes dias. Toque num dia acima pra criar a primeira.
            </p>
          ) : null}

          {itens.map((reserva) => {
            const bar = barSpan(days, reserva.dataEntrada, reserva.dataSaidaQuadro);
            return (
              <div key={reserva.id} className="contents">
                <div className="pr-2">
                  <p className="truncate text-sm font-semibold text-concreto">{reserva.petNome}</p>
                  <p className="truncate text-xs text-aco">{reserva.tutorNome}</p>
                </div>
                {days.map((day, index) => {
                  if (bar && bar.start === index) {
                    return (
                      <button
                        key={`${reserva.id}-${day}`}
                        type="button"
                        onClick={() => setAberta(reserva)}
                        className="relative h-9 text-left"
                        style={{ gridColumn: `span ${bar.span}` }}
                        aria-label={`Estadia de ${reserva.petNome}: ${formatarDataCurta(reserva.dataEntrada)} até ${formatarDataCurta(reserva.dataSaida)}`}
                      >
                        <span className="flex h-full items-center rounded-lg bg-luz-servico/20 px-2 text-[11px] font-medium text-luz-servico hover:bg-luz-servico/30">
                          <span className="truncate">{reserva.statusLabel}</span>
                        </span>
                      </button>
                    );
                  }
                  if (bar && index > bar.start && index < bar.start + bar.span) return null;
                  return (
                    <button
                      key={`${reserva.id}-${day}`}
                      type="button"
                      tabIndex={-1}
                      aria-hidden
                      onClick={() => setGaveta({ dateKey: day })}
                      className="h-9 rounded-lg hover:bg-concreto/[0.04]"
                    />
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>

      {gaveta ? (
        <AgendamentoGaveta
          tenantSlug={tenantSlug}
          modo="reserva"
          prefill={gaveta}
          onClose={() => setGaveta(null)}
        />
      ) : null}
      {aberta ? (
        <ReservaDetalhe
          tenantSlug={tenantSlug}
          reserva={aberta}
          onClose={() => setAberta(null)}
          onRemarcar={() => {
            const r = aberta;
            setAberta(null);
            setGaveta({
              reserva: {
                id: r.id,
                petNome: r.petNome,
                tutorNome: r.tutorNome,
                tipo: r.tipo,
                checkinKey: r.dataEntrada,
                checkoutKey: r.dataSaida,
              },
            });
          }}
        />
      ) : null}
    </div>
  );
}
