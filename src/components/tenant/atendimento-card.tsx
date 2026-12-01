"use client";

import {
  IconBell,
  IconCheck,
  IconClock,
  IconClockX,
  IconX,
} from "@/components/tenant/financeiro-icons";
import { Button } from "@/components/ui/button";
import { PremiumCard } from "@/components/ui/premium-card";
import { cn } from "@/lib/cn";
import { RowMenu } from "@/components/ui/row-menu";
import { IconeAtendimento } from "@/components/tenant/icone-atendimento";
import {
  STATUS_VISUAL_CONFIG,
  type StatusVisualAtendimento,
} from "@/lib/atendimento-status";
import { statusVisualConfig } from "@/lib/petshop-status-operacional";
import { getAtendimentoStatusCardStyle } from "@/lib/atendimento-status-visual";
import { formatarDuracao, formatarMoeda } from "@/lib/format";
import type { AtendimentoItem } from "@/actions/tenant/atendimentos";
import { PortfolioAtalhoButton } from "@/components/tenant/portfolio/portfolio-atalho-button";
import { PetFichaAtendimento } from "@/components/tenant/pets/pet-ficha-atendimento";
import type { ServicoOpcao } from "@/components/tenant/servicos-agendamento-selecao";
import { VincularPlanoModal } from "@/components/tenant/atendimento-pdv-modals";
import { VenderProdutoFolha } from "@/components/tenant/agendamento-acoes";
import { SelosEstetica } from "@/components/tenant/selos-estetica";
import { toDateKeyBR } from "@/lib/agenda-date";
import { ShoppingBag, Tag, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

/**
 * Desfazer venda/plano só no dia do atendimento e com ele em andamento ou
 * concluído — dias anteriores já podem ter entrado em fechamento financeiro.
 */
function podeDesfazerNoCard(item: AtendimentoItem): boolean {
  return (
    (item.statusVisual === "EM_ATENDIMENTO" ||
      item.statusVisual === "CONCLUIDO") &&
    toDateKeyBR(new Date(item.dataHoraInicio)) === toDateKeyBR(new Date())
  );
}

function useDesfazerPdv(
  tenantSlug: string | undefined,
  item: AtendimentoItem,
  onRefresh?: () => void,
) {
  const [desfazendoId, setDesfazendoId] = useState<string | null>(null);

  async function executar(
    id: string,
    url: string,
    mensagemSucesso: string,
    mensagemErro: string,
  ) {
    if (!tenantSlug) return;
    setDesfazendoId(id);
    try {
      const response = await fetch(
        `${url}?tenant=${encodeURIComponent(tenantSlug)}`,
        { method: "DELETE" },
      );
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        toast.error(data.error ?? mensagemErro);
        return;
      }
      toast.success(mensagemSucesso);
      onRefresh?.();
    } catch {
      toast.error(mensagemErro);
    } finally {
      setDesfazendoId(null);
    }
  }

  function desfazerVenda(venda: AtendimentoItem["produtosVendidos"][number]) {
    if (!confirm(`Desfazer venda de ${venda.nome}?`)) return;
    void executar(
      venda.id,
      `/api/tenant/produtos/vendas/${encodeURIComponent(venda.id)}`,
      "Venda desfeita. Estoque restaurado.",
      "Não foi possível desfazer a venda.",
    );
  }

  function desvincularPlano(plano: NonNullable<AtendimentoItem["planoAtivo"]>) {
    if (!confirm(`Desvincular plano ${plano.nome} de ${item.clienteNome}?`)) return;
    void executar(
      plano.assinaturaId,
      `/api/tenant/planos/assinaturas/${encodeURIComponent(plano.assinaturaId)}`,
      "Plano desvinculado.",
      "Não foi possível desvincular o plano.",
    );
  }

  return { desfazendoId, desfazerVenda, desvincularPlano };
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function ProfissionalAvatar({ nome }: { nome: string }) {
  return (
    <span
      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold"
      style={{
        background:
          "color-mix(in srgb, var(--color-accent, var(--accent)) 20%, transparent)",
        border:
          "1px solid color-mix(in srgb, var(--color-accent, var(--accent)) 40%, transparent)",
        color: "var(--color-accent, var(--accent))",
      }}
      aria-hidden
    >
      {getInitials(nome)}
    </span>
  );
}

function StatusIcon({
  status,
  nicho,
  className,
}: {
  status: StatusVisualAtendimento;
  nicho?: string | null;
  className?: string;
}) {
  const props = { size: 14, className };

  switch (status) {
    case "AGUARDANDO":
      return <IconClock {...props} />;
    case "HORA_CHEGOU":
      return <IconBell {...props} />;
    case "EM_ATENDIMENTO":
      return <IconeAtendimento nicho={nicho} {...props} />;
    case "CONCLUIDO":
      return <IconCheck {...props} />;
    case "ATRASADO":
      return <IconClockX {...props} />;
    case "CANCELADO":
    case "FALTOU":
      return <IconX {...props} />;
    default:
      return <IconClock {...props} />;
  }
}

type AtendimentoCardProps = {
  item: AtendimentoItem;
  isPending: boolean;
  subSegmento?: string | null;
  isEstetica?: boolean;
  tenantSlug?: string;
  temPlanos?: boolean;
  onRefresh?: () => void;
  onChamar: (id: string) => void;
  onConcluir: (id: string, observacaoPet?: string, servicoIdsExtras?: string[]) => void;
  servicos?: ServicoOpcao[];
  onFaltou: (id: string) => void;
  onCancelar: (id: string) => void;
};

export function AtendimentoCard({
  item,
  isPending,
  subSegmento,
  isEstetica = false,
  tenantSlug,
  temPlanos = false,
  onRefresh,
  servicos = [],
  onChamar,
  onConcluir,
  onFaltou,
  onCancelar,
}: AtendimentoCardProps) {
  const config = statusVisualConfig(item.statusVisual, subSegmento);
  const isFinalizado =
    item.statusVisual === "CONCLUIDO" ||
    item.statusVisual === "CANCELADO" ||
    item.statusVisual === "FALTOU";
  const [detalheOpen, setDetalheOpen] = useState(false);
  const podeDesfazer = Boolean(tenantSlug) && podeDesfazerNoCard(item);
  const { desfazendoId, desfazerVenda, desvincularPlano } = useDesfazerPdv(
    tenantSlug,
    item,
    onRefresh,
  );

  return (
    <PremiumCard
      context="atendimentos"
      hoverable
      padding="sm"
      className={cn(
        "agenda-status-card relative gap-0 md:p-5",
        item.statusVisual === "CANCELADO" &&
          "opacity-60 line-through decoration-concreto/40",
        item.statusVisual === "FALTOU" && "opacity-75",
      )}
      style={getAtendimentoStatusCardStyle(item.statusVisual)}
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-[80px_minmax(0,1fr)_160px_140px_auto] md:items-start md:gap-x-4">
        <div className="shrink-0">
          <p
            className="text-xl font-bold leading-tight"
            style={{ color: config.color }}
          >
            {item.horaInicio}
          </p>
          <p className="mt-0.5 text-base text-aco">{item.tempoRelativo}</p>
        </div>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            {item.pet ? (
              <PetFichaAtendimento pet={item.pet} tutorNome={item.clienteNome} />
            ) : (
              <p className="text-base font-semibold text-concreto">
                {item.clienteNome}
              </p>
            )}
            {item.tipoEntrada === "ENCAIXE" || item.tipoEntrada === "PRESENCIAL" ? (
              <span className="rounded-md bg-accent/15 px-1.5 py-0.5 text-xs font-medium uppercase tracking-wide text-accent">
                Sem horário
              </span>
            ) : null}
          </div>
          <p className="mt-0.5 text-base text-aco">{item.clienteTelefone}</p>
          {item.enderecoBusca ? (
            <p className="mt-1 text-sm text-aco">Busca: {item.enderecoBusca}</p>
          ) : null}
          {item.instrucoesEspeciais ? (
            <p className="mt-1 text-sm text-aco">Instruções: {item.instrucoesEspeciais}</p>
          ) : null}
        </div>

        <div className="min-w-0 md:w-40">
          <button
            type="button"
            onClick={() => setDetalheOpen((o) => !o)}
            className="text-left"
          >
            <p className="text-base text-concreto">{item.servicoNome}</p>
            <p className="mt-0.5 text-base text-aco">
              {formatarDuracao(item.servicoDuracaoMinutos)}
            </p>
          </button>
          {detalheOpen && item.servicosDetalhe.length > 1 ? (
            <ul className="mt-2 space-y-1 border-t border-concreto/10 pt-2">
              {item.servicosDetalhe.map((servico) => (
                <li
                  key={servico.id}
                  className="flex flex-wrap items-center gap-2 text-xs text-aco"
                >
                  <span className="text-concreto">{servico.nome}</span>
                  <span>{formatarMoeda(servico.valor)}</span>
                  {servico.cobertoPlano ? (
                    <span className="rounded-md bg-[color-mix(in_srgb,var(--accent)_15%,transparent)] px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-[var(--accent)]">
                      Plano
                    </span>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : null}
          {item.produtosVendidos.length > 0 ? (
            <ul className="mt-2 space-y-1 border-t border-concreto/10 pt-2">
              {item.produtosVendidos.map((produto) => (
                <li
                  key={produto.id}
                  className="flex flex-wrap items-center gap-1.5 text-xs text-aco"
                >
                  <ShoppingBag size={12} aria-hidden />
                  <span className="text-concreto">
                    {produto.quantidade}× {produto.nome}
                  </span>
                  <span>{formatarMoeda(produto.total)}</span>
                  {podeDesfazer ? (
                    <button
                      type="button"
                      onClick={() => desfazerVenda(produto)}
                      disabled={desfazendoId !== null}
                      className="ml-auto inline-flex h-5 w-5 items-center justify-center rounded-md text-aco transition-colors hover:bg-error/10 hover:text-error disabled:opacity-50"
                      aria-label={`Desfazer venda de ${produto.nome}`}
                      title="Desfazer venda"
                    >
                      <X size={12} aria-hidden />
                    </button>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        <div className="flex min-w-0 items-center gap-2 md:w-[140px]">
          <ProfissionalAvatar nome={item.profissionalNome} />
          <p className="min-w-0 break-words text-base text-aco">
            {item.profissionalNome}
          </p>
        </div>

        <div className="flex flex-col items-start gap-3 md:items-end">
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-base font-medium",
              item.statusVisual === "HORA_CHEGOU" && "[&_svg]:animate-pulse",
              item.statusVisual === "EM_ATENDIMENTO" && "[&_svg]:animate-bounce",
            )}
            style={{ background: config.bgColor, color: config.color }}
          >
            <StatusIcon
              status={item.statusVisual}
              nicho={isEstetica ? "ESTETICA" : subSegmento ? "PETSHOP" : "BARBEARIA"}
            />
            {config.label}
          </span>

          {item.planoAtivo ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[color-mix(in_srgb,var(--accent)_15%,transparent)] px-2.5 py-1 text-xs font-medium text-[var(--accent)]">
              <Tag size={12} aria-hidden />
              {item.planoAtivo.nome}
              {item.planoAtivo.sessoesTotal != null ? (
                <span className="font-normal">
                  · {item.planoAtivo.sessoesRestantes} de {item.planoAtivo.sessoesTotal}
                </span>
              ) : null}
              {podeDesfazer && item.planoAtivo.vinculadoHoje ? (
                <button
                  type="button"
                  onClick={() => desvincularPlano(item.planoAtivo!)}
                  disabled={desfazendoId !== null}
                  className="-mr-1 inline-flex h-4 w-4 items-center justify-center rounded-full transition-colors hover:bg-[color-mix(in_srgb,var(--accent)_25%,transparent)] disabled:opacity-50"
                  aria-label={`Desvincular plano ${item.planoAtivo.nome}`}
                  title="Desvincular plano"
                >
                  <X size={11} aria-hidden />
                </button>
              ) : null}
            </span>
          ) : null}

          {!isFinalizado ? (
            <AtendimentoAcoes
              item={item}
              isPending={isPending}
              subSegmento={subSegmento}
              servicos={servicos}
              onChamar={onChamar}
              onConcluir={onConcluir}
              onFaltou={onFaltou}
              onCancelar={onCancelar}
            />
          ) : isEstetica && tenantSlug && item.statusVisual === "CONCLUIDO" ? (
            <PortfolioAtalhoButton
              tenantSlug={tenantSlug}
              prefill={{
                atendimentoId: item.id,
                clienteId: item.clienteId,
                clienteNome: item.clienteNome,
                profissionalId: item.profissionalId,
                servicoId: item.servicoId ?? undefined,
                titulo: item.servicoNome !== "—" ? item.servicoNome : undefined,
              }}
            />
          ) : null}

          {tenantSlug && isEstetica && !isFinalizado ? (
            <SelosEstetica
              tenantSlug={tenantSlug}
              clienteId={item.clienteId}
              clienteNome={item.clienteNome}
              subSegmento={subSegmento}
            />
          ) : null}

          {tenantSlug &&
          item.statusVisual !== "CANCELADO" &&
          item.statusVisual !== "FALTOU" ? (
            <AtendimentoPdvAcoes
              item={item}
              tenantSlug={tenantSlug}
              temPlanos={temPlanos}
              onRefresh={onRefresh}
            />
          ) : null}
        </div>
      </div>
    </PremiumCard>
  );
}

function AtendimentoPdvAcoes({
  item,
  tenantSlug,
  temPlanos,
  onRefresh,
}: {
  item: AtendimentoItem;
  tenantSlug: string;
  temPlanos: boolean;
  onRefresh?: () => void;
}) {
  const [modal, setModal] = useState<"PRODUTO" | "PLANO" | null>(null);

  return (
    <>
      <div className="flex flex-wrap gap-1.5 md:justify-end">
        <button
          type="button"
          onClick={() => setModal("PRODUTO")}
          className="inline-flex items-center gap-1.5 rounded-lg border border-concreto/10 px-2.5 py-1.5 text-xs text-aco transition-colors hover:bg-concreto/[0.04] hover:text-concreto"
        >
          <ShoppingBag size={14} aria-hidden />
          Vender produto
        </button>
        {temPlanos ? (
          <button
            type="button"
            onClick={() => setModal("PLANO")}
            className="inline-flex items-center gap-1.5 rounded-lg border border-concreto/10 px-2.5 py-1.5 text-xs text-aco transition-colors hover:bg-concreto/[0.04] hover:text-concreto"
          >
            <Tag size={14} aria-hidden />
            Vincular plano
          </button>
        ) : null}
      </div>

      {modal === "PRODUTO" ? (
        <VenderProdutoFolha
          tenantSlug={tenantSlug}
          alvo={{ agendamentoId: item.id, clienteId: item.clienteId, clienteNome: item.clienteNome }}
          onClose={() => setModal(null)}
          onVendido={() => onRefresh?.()}
        />
      ) : null}

      {modal === "PLANO" ? (
        <VincularPlanoModal
          tenantSlug={tenantSlug}
          clienteId={item.clienteId}
          clienteNome={item.clienteNome}
          onClose={() => setModal(null)}
          onSuccess={() => onRefresh?.()}
        />
      ) : null}
    </>
  );
}

function AtendimentoAcoes({
  item,
  isPending,
  subSegmento,
  onChamar,
  onConcluir,
  onFaltou,
  onCancelar,
  servicos = [],
}: AtendimentoCardProps) {
  const { statusVisual } = item;
  const [observacaoPet, setObservacaoPet] = useState(item.observacaoPet ?? "");
  const [extrasIds, setExtrasIds] = useState<string[]>([]);
  const extrasDisponiveis = servicos.filter(
    (servico) => !item.servicosDetalhe.some((atual) => atual.id === servico.id),
  );

  if (statusVisual === "EM_ATENDIMENTO") {
    return (
      <div className="flex w-full flex-col gap-2 md:w-auto md:items-end">
        {subSegmento === "DOG_WALKER" || subSegmento === "HOTEL_CRECHE" ? (
          <textarea
            value={observacaoPet}
            onChange={(event) => setObservacaoPet(event.target.value)}
            placeholder={
              subSegmento === "DOG_WALKER"
                ? "Como o pet se comportou no passeio"
                : "Como o pet está na saída"
            }
            className="min-h-16 w-full rounded-xl border border-concreto/10 bg-surface px-3 py-2 text-sm text-concreto md:w-56"
          />
        ) : null}
        {subSegmento === "HOTEL_CRECHE" && extrasDisponiveis.length > 0 ? (
          <fieldset className="w-full rounded-xl border border-concreto/10 p-3 md:w-56">
            <legend className="px-1 text-xs font-medium text-aco">Extras na saída</legend>
            <div className="space-y-2">
              {extrasDisponiveis.map((servico) => {
                const checked = extrasIds.includes(servico.id);
                return (
                  <label key={servico.id} className="flex items-center gap-2 text-sm text-concreto">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setExtrasIds((atual) =>
                          checked
                            ? atual.filter((id) => id !== servico.id)
                            : [...atual, servico.id],
                        )
                      }
                    />
                    <span className="min-w-0 flex-1 truncate">{servico.nome}</span>
                    <span className="shrink-0 text-xs text-aco">
                      {formatarMoeda(servico.preco)}
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        ) : null}
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={isPending}
            onClick={() => onConcluir(item.id, observacaoPet, extrasIds)}
            className="flex-1 md:flex-none"
          >
            Concluir
          </Button>
          <RowMenu
            itens={[
              {
                label: "Marcar como faltou",
                disabled: isPending,
                onSelect: () => onFaltou(item.id),
              },
            ]}
          />
        </div>
      </div>
    );
  }

  if (
    statusVisual === "AGUARDANDO" ||
    statusVisual === "HORA_CHEGOU" ||
    statusVisual === "ATRASADO"
  ) {
    return (
      <div className="flex w-full flex-col gap-2 md:w-auto md:items-end">
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={isPending}
            onClick={() => onChamar(item.id)}
            className="flex-1 md:flex-none"
          >
            Chamar
          </Button>
          <RowMenu
            itens={[
              {
                label: "Cancelar",
                destrutivo: true,
                disabled: isPending,
                onSelect: () => onCancelar(item.id),
              },
            ]}
          />
        </div>
      </div>
    );
  }

  return null;
}
