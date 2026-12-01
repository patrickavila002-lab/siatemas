"use client";

import {
  atualizarStatusAgendamento,
  type AgendaWhatsAppContext,
} from "@/actions/tenant/agenda";
import { AgendaDetalheSheet } from "@/components/tenant/agenda-detalhe-sheet";
import {
  CancelarHorarioDialog,
  ConcluirFolha,
  type CancelarAlvo,
  type ConcluirAlvo,
} from "@/components/tenant/agendamento-acoes";
import { WhatsAppNotificarModal } from "@/components/tenant/whatsapp-notificar-modal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  PremiumCard,
  PremiumCardGrid,
} from "@/components/ui/premium-card";
import {
  STATUS_AGENDAMENTO_LABELS,
  STATUS_AGENDAMENTO_VARIANT,
} from "@/lib/agenda-status";
import { getAgendaStatusCardStyle } from "@/lib/agenda-status-visual";
import { formatarMoeda } from "@/lib/format";
import type { StatusAgendamento } from "@/generated/prisma/client";
import type { PetResumoAgendamento } from "@/lib/petshop-agendamento";
import { PetFichaAtendimento } from "@/components/tenant/pets/pet-ficha-atendimento";
import { PetAlertaIcone } from "@/components/tenant/pets/pet-alerta-inline";
import {
  TurnoCard,
  TurnoSheet,
  type TurnoAgenda,
} from "@/components/tenant/agenda-turno";
import { agruparTurnos } from "@/lib/passeio-turno";
import { cn } from "@/lib/cn";
import { rotinaDoDiaAcao } from "@/actions/tenant/chefes-agenda";
import { useChefes } from "@/components/chefes/chefe-ui";
import { RotinaNoCard, RotinaNoDia } from "@/components/chefes/rotina-agenda";
import { toDateKeyBR } from "@/lib/agenda-date";
import type { LeituraRotinaDia } from "@/lib/chefes/painel/rotina-agenda";
import { EmptyState } from "@/components/ui/empty-state";
import { Panel } from "@/components/ui/panel";
import {
  montarMensagemWhatsAppAgendamento,
  type WhatsAppTemplatesConfig,
} from "@/lib/whatsapp-templates";
import { CalendarOff } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition, type ReactNode } from "react";
import { toast } from "sonner";

const AGENDA_VISIVEL_INICIAL = 9;

export type ServicoDetalheAgenda = {
  id: string;
  nome: string;
  valor: number;
  duracaoMinutos: number;
  cobertoPlano: boolean;
};

export type AgendaDiaItem = {
  id: string;
  horario: string;
  horaInicio: string;
  clienteNome: string;
  clienteTelefone: string;
  servicoNome: string;
  servicoDuracaoMinutos: number;
  servicoIds: string[];
  servicosDetalhe: ServicoDetalheAgenda[];
  profissionalNome: string;
  profissionalId: string;
  servicoId: string | null;
  status: StatusAgendamento;
  dataHoraInicio: string;
  dateKey: string;
  precoCobrado: string;
  pet: PetResumoAgendamento | null;
  /** Passeio em grupo: capacidade do serviço (> 1 agrupa o turno). */
  capacidadeTurno?: number;
};

type AgendaDayListProps = {
  tenantSlug: string;
  dateLabel: string;
  agendamentos: AgendaDiaItem[];
  whatsappTemplates: WhatsAppTemplatesConfig;
  onEditar: (agendamento: AgendaDiaItem) => void;
  onNovoAgendamento: () => void;
  podeCriarAgendamento?: boolean;
  onRefresh?: () => void;
  loading?: boolean;
  /** Gerente Rotina: onde marcar presença quando ainda não há nada marcado. */
  atendimentosHref: string;
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function ProfissionalAvatar({ nome }: { nome: string }) {
  return (
    <span
      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold"
      style={{
        background:
          "color-mix(in srgb, var(--accent-clientes) 20%, transparent)",
        border:
          "1px solid color-mix(in srgb, var(--accent-clientes) 40%, transparent)",
        color: "var(--accent-clientes)",
      }}
      aria-hidden
    >
      {getInitials(nome)}
    </span>
  );
}

function StatusBadge({ status }: { status: StatusAgendamento }) {
  if (status === "AGUARDANDO") {
    return (
      <Badge
        className="shrink-0 text-base"
        style={{
          background:
            "color-mix(in srgb, var(--accent-avaliacoes) 12%, var(--surface))",
          color: "var(--accent-avaliacoes)",
        }}
      >
        {STATUS_AGENDAMENTO_LABELS[status]}
      </Badge>
    );
  }

  if (status === "COMPARECEU") {
    return (
      <Badge
        className="shrink-0 text-base"
        style={{
          background:
            "color-mix(in srgb, var(--accent-clientes) 12%, var(--surface))",
          color: "var(--accent-clientes)",
        }}
      >
        {STATUS_AGENDAMENTO_LABELS[status]}
      </Badge>
    );
  }

  if (status === "FALTOU") {
    return (
      <Badge
        className="shrink-0 text-base"
        style={{
          background: "color-mix(in srgb, var(--error) 12%, var(--surface))",
          color: "var(--error)",
        }}
      >
        {STATUS_AGENDAMENTO_LABELS[status]}
      </Badge>
    );
  }

  return (
    <Badge
      variant={STATUS_AGENDAMENTO_VARIANT[status]}
      className="shrink-0 text-base"
    >
      {STATUS_AGENDAMENTO_LABELS[status]}
    </Badge>
  );
}

type AgendamentoCardProps = {
  /** Gerente Rotina: histórico de presença de quem está marcado. */
  rotina?: ReactNode;
  agendamento: AgendaDiaItem;
  onSelect: (agendamento: AgendaDiaItem) => void;
  onRemarcar: (agendamento: AgendaDiaItem) => void;
  onCancelar: (agendamento: AgendaDiaItem) => void;
};

export function cancelarAlvoDe(item: AgendaDiaItem): CancelarAlvo {
  return {
    id: item.id,
    clienteNome: item.pet?.nome ? `${item.pet.nome} (${item.clienteNome})` : item.clienteNome,
    dateKey: item.dateKey,
    horaInicio: item.horaInicio,
  };
}

export function concluirAlvoDe(item: AgendaDiaItem): ConcluirAlvo {
  const temPlano = item.servicosDetalhe.some((s) => s.cobertoPlano);
  return {
    id: item.id,
    clienteId: "",
    clienteNome: item.pet?.nome ? `${item.pet.nome} · ${item.clienteNome}` : item.clienteNome,
    servicoNome: item.servicoNome,
    valor: Number(item.precoCobrado),
    coberto: temPlano ? "Coberto pelo plano ou pacote do cliente (usa 1 sessão)." : null,
  };
}

/** Ações direto no card, sem abrir o detalhe (Remarcar e Cancelar). */
function AcoesNoCard({
  agendamento,
  onRemarcar,
  onCancelar,
}: {
  agendamento: AgendaDiaItem;
  onRemarcar: (a: AgendaDiaItem) => void;
  onCancelar: (a: AgendaDiaItem) => void;
}) {
  if (agendamento.status === "CANCELADO" || agendamento.status === "COMPARECEU") return null;
  return (
    <div
      className="flex gap-2 border-t border-border/70 pt-2"
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        onClick={() => onRemarcar(agendamento)}
        className="rounded-lg px-2.5 py-1.5 text-sm font-medium text-foreground hover:bg-concreto/[0.05]"
        aria-label={`Remarcar ${agendamento.pet?.nome ?? agendamento.clienteNome}`}
      >
        Remarcar
      </button>
      <button
        type="button"
        onClick={() => onCancelar(agendamento)}
        className="rounded-lg px-2.5 py-1.5 text-sm font-medium text-error hover:bg-error/10"
        aria-label={`Cancelar ${agendamento.pet?.nome ?? agendamento.clienteNome}`}
      >
        Cancelar
      </button>
    </div>
  );
}

function AgendamentoCard({ agendamento, onSelect, onRemarcar, onCancelar, rotina }: AgendamentoCardProps) {
  const temPlano = agendamento.servicosDetalhe.some((s) => s.cobertoPlano);

  return (
    <PremiumCard
      context="agenda"
      interactive
      hoverable
      padding="sm"
      className={cn(
        "agenda-status-card relative gap-2.5",
        agendamento.status === "CANCELADO" && "opacity-60",
      )}
      style={getAgendaStatusCardStyle(agendamento.status)}
      onClick={() => onSelect(agendamento)}
      aria-label={`Agendamento de ${agendamento.clienteNome} às ${agendamento.horaInicio}`}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-2xl font-bold leading-none text-foreground">
          {agendamento.horaInicio}
        </p>
        <div className="flex flex-wrap items-center justify-end gap-1.5">
          {agendamento.pet ? (
            <PetAlertaIcone
              alergias={agendamento.pet.alergias}
              observacoes={agendamento.pet.observacoes}
            />
          ) : null}
          <StatusBadge status={agendamento.status} />
          {temPlano ? (
            <Badge
              className="text-base"
              style={{
                background:
                  "color-mix(in srgb, var(--status-confirmado) 15%, var(--surface))",
                color: "var(--status-confirmado)",
              }}
            >
              Plano
            </Badge>
          ) : null}
        </div>
      </div>

      {agendamento.pet ? (
        <PetFichaAtendimento
          pet={agendamento.pet}
          tutorNome={agendamento.clienteNome}
          compact
        />
      ) : (
        <p className="text-base font-semibold text-foreground">
          {agendamento.clienteNome}
        </p>
      )}

      <p className="line-clamp-2 text-base text-muted">
        {agendamento.servicoNome}
      </p>

      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <ProfissionalAvatar nome={agendamento.profissionalNome} />
          <span className="truncate text-base text-muted">
            {agendamento.profissionalNome}
          </span>
        </div>
        <p className="shrink-0 text-base font-semibold text-foreground">
          {formatarMoeda(Number(agendamento.precoCobrado))}
        </p>
      </div>
      {rotina}
      <AcoesNoCard agendamento={agendamento} onRemarcar={onRemarcar} onCancelar={onCancelar} />
    </PremiumCard>
  );
}

export function AgendaDayList({
  tenantSlug,
  dateLabel,
  agendamentos,
  whatsappTemplates,
  onEditar,
  onNovoAgendamento,
  podeCriarAgendamento = true,
  onRefresh,
  loading,
  atendimentosHref,
}: AgendaDayListProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [selectedAgendamento, setSelectedAgendamento] =
    useState<AgendaDiaItem | null>(null);
  const [whatsAppPrompt, setWhatsAppPrompt] =
    useState<AgendaWhatsAppContext | null>(null);
  // "Ver mais" vale só para o dia em que foi tocado.
  const [expandidoEm, setExpandidoEm] = useState<string | null>(null);
  const expanded = expandidoEm === dateLabel;
  const [turnoAberto, setTurnoAberto] = useState<TurnoAgenda | null>(null);
  const [cancelarAlvo, setCancelarAlvo] = useState<CancelarAlvo | null>(null);
  const [concluirAlvo, setConcluirAlvo] = useState<ConcluirAlvo | null>(null);

  function aposAcao() {
    setSelectedAgendamento(null);
    onRefresh?.();
    router.refresh();
  }

  // Gerente Rotina: lê em código o histórico de presença de quem está no dia.
  const { modo } = useChefes();
  const [rotina, setRotina] = useState<LeituraRotinaDia | null>(null);
  const idsDoDia = agendamentos.map((a) => a.id).join(",");
  useEffect(() => {
    if (modo !== "real") return;
    let vivo = true;
    rotinaDoDiaAcao(tenantSlug, idsDoDia ? idsDoDia.split(",") : [])
      .then((r) => {
        if (vivo) setRotina(r);
      })
      .catch(() => {});
    return () => {
      vivo = false;
    };
  }, [modo, tenantSlug, idsDoDia]);
  const [agoraMs] = useState(() => Date.now());
  const hojeKey = toDateKeyBR(new Date(agoraMs));

  // Passeio em grupo vira um bloco só; o resto segue um card por agendamento.
  const blocos = agruparTurnos(agendamentos);
  const visibleBlocos = expanded ? blocos : blocos.slice(0, AGENDA_VISIVEL_INICIAL);
  const hasMore = blocos.length > AGENDA_VISIVEL_INICIAL;
  const hiddenCount = blocos.length - AGENDA_VISIVEL_INICIAL;

  function handleStatus(agendamentoId: string, status: StatusAgendamento) {
    startTransition(async () => {
      const result = await atualizarStatusAgendamento(
        tenantSlug,
        agendamentoId,
        status,
      );

      if (result.success) {
        const envio = result.whatsappEnvio;

        if (envio?.sessaoPerdida) {
          toast.warning(
            "WhatsApp desconectado — reconecte em Configurações > WhatsApp",
          );
        } else if (envio?.sucesso) {
          toast.success("Cliente avisado no WhatsApp");
        } else if (envio?.automatico && !envio.sucesso) {
          toast.warning("WhatsApp indisponível — avise manualmente");
        }

        if (result.whatsapp) {
          if (!envio?.sucesso) {
            toast.success(result.message, {
              duration: 8000,
              action: {
                label: "Avisar no WhatsApp",
                onClick: () => setWhatsAppPrompt(result.whatsapp!),
              },
            });
          }
        } else if (!envio?.sucesso) {
          toast.success(result.message);
        }

        setSelectedAgendamento((current) =>
          current?.id === agendamentoId ? null : current,
        );
        onRefresh?.();
        router.refresh();
        return;
      }

      toast.error(result.message);
    });
  }

  const contagem = `${agendamentos.length} ${agendamentos.length === 1 ? "agendamento" : "agendamentos"}`;

  return (
    <>
      <Panel
        title={<span className="capitalize">{dateLabel}</span>}
        action={
          <span className="flex flex-wrap items-center justify-end gap-2">
            <RotinaNoDia leitura={rotina} atendimentosHref={atendimentosHref} />
            <span className="text-sm text-aco">{contagem}</span>
          </span>
        }
        padded={false}
      >
        {loading ? (
          <p className="px-5 py-10 text-center text-sm text-aco">Carregando agendamentos...</p>
        ) : agendamentos.length === 0 ? (
          <EmptyState
            icone={<CalendarOff />}
            titulo="Nenhum agendamento neste dia"
            texto="Marque o primeiro horário deste dia."
            acao={
              <Button
                type="button"
                onClick={onNovoAgendamento}
                aria-disabled={!podeCriarAgendamento}
                style={
                  !podeCriarAgendamento
                    ? { opacity: 0.5, pointerEvents: "auto" }
                    : undefined
                }
              >
                Marcar neste dia
              </Button>
            }
          />
        ) : (
          <div className="premium-data-shell" data-accent-context="agenda">
            <PremiumCardGrid>
              {visibleBlocos.map((bloco) =>
                bloco.tipo === "turno" ? (
                  <TurnoCard
                    key={bloco.chave}
                    turno={bloco}
                    onSelect={setTurnoAberto}
                    onAbrirPet={setSelectedAgendamento}
                    onRemarcar={onEditar}
                    onCancelar={(item) => setCancelarAlvo(cancelarAlvoDe(item))}
                  />
                ) : (
                  <AgendamentoCard
                    key={bloco.item.id}
                    agendamento={bloco.item}
                    rotina={
                      <RotinaNoCard
                        risco={rotina?.porAgendamento[bloco.item.id]}
                        nome={bloco.item.clienteNome}
                        telefone={bloco.item.clienteTelefone}
                        servico={bloco.item.servicoNome}
                        dateKey={bloco.item.dateKey}
                        hojeKey={hojeKey}
                        hora={bloco.item.horaInicio}
                        futuro={
                          (bloco.item.status === "AGUARDANDO" || bloco.item.status === "CONFIRMADO") &&
                          new Date(bloco.item.dataHoraInicio).getTime() > agoraMs
                        }
                      />
                    }
                    onSelect={setSelectedAgendamento}
                    onRemarcar={onEditar}
                    onCancelar={(item) => setCancelarAlvo(cancelarAlvoDe(item))}
                  />
                ),
              )}
            </PremiumCardGrid>

            {hasMore && !expanded ? (
              <div className="flex justify-center border-t border-border px-5 py-3">
                <button
                  type="button"
                  onClick={() => setExpandidoEm(dateLabel)}
                  className="text-sm font-medium text-foreground underline-offset-4 hover:underline"
                >
                  Ver mais agendamentos ({hiddenCount})
                </button>
              </div>
            ) : null}
          </div>
        )}
      </Panel>

      <TurnoSheet
        turno={turnoAberto}
        onClose={() => setTurnoAberto(null)}
        onAbrirPet={(item) => {
          setTurnoAberto(null);
          setSelectedAgendamento(item);
        }}
      />

      <AgendaDetalheSheet
        agendamento={selectedAgendamento}
        isPending={isPending}
        onClose={() => setSelectedAgendamento(null)}
        onStatus={handleStatus}
        onRemarcar={onEditar}
        onCancelar={(item) => setCancelarAlvo(cancelarAlvoDe(item))}
        onConcluir={(item) => setConcluirAlvo(concluirAlvoDe(item))}
      />

      {cancelarAlvo ? (
        <CancelarHorarioDialog
          tenantSlug={tenantSlug}
          alvo={cancelarAlvo}
          templates={whatsappTemplates}
          onClose={() => setCancelarAlvo(null)}
          onCancelado={aposAcao}
        />
      ) : null}

      {concluirAlvo ? (
        <ConcluirFolha
          tenantSlug={tenantSlug}
          alvo={concluirAlvo}
          onClose={() => setConcluirAlvo(null)}
          onConcluido={aposAcao}
        />
      ) : null}

      {whatsAppPrompt ? (
        <WhatsAppNotificarModal
          nome={whatsAppPrompt.dados.nome}
          telefone={whatsAppPrompt.dados.telefone}
          mensagemInicial={montarMensagemWhatsAppAgendamento(
            whatsAppPrompt.tipo,
            whatsappTemplates,
            whatsAppPrompt.dados,
          )}
          titulo="Avisar cliente no WhatsApp"
          descricao={`Revise a mensagem e abra o WhatsApp para avisar ${whatsAppPrompt.dados.nome} sobre o cancelamento. O envio é opcional.`}
          onClose={() => setWhatsAppPrompt(null)}
        />
      ) : null}
    </>
  );
}
