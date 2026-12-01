"use client";

import { alternarModulo } from "@/actions/tenant/modulos";
import { SaudacaoTopo } from "@/components/tenant/dashboard/saudacao-topo";
import {
  CrescaCard,
  ItensHoje,
  PendenciasAvisos,
  ReceitaNumeros,
} from "@/components/tenant/painel-dinheiro";
import { PainelTour } from "@/components/tenant/painel-tour";
import { KpiFaixa } from "@/components/ui/kpi-faixa";
import { Panel, PanelGrid } from "@/components/ui/panel";
import { MODULOS_PET, type Modulo, type ModuloId } from "@/lib/modulos-unidade";

/** O que muda entre pet shop e estética no mesmo painel. */
export type TextosPainelNicho = {
  emojiPasso: string;
  semHorario: string;
  vazioHoje: string;
};

const TEXTOS_PET: TextosPainelNicho = {
  emojiPasso: "🐾",
  semHorario: "Pet chegou sem horário? Registrar atendimento",
  vazioHoje: "Nenhum pet na agenda de hoje.",
};
import type { PainelClima } from "@/lib/painel-clima";
import type { PainelPasso } from "@/lib/painel-onboarding-guiado";
import type { PainelPetData } from "@/lib/painel-pet";
import type { PainelTourFinal, PainelTourPasso } from "@/lib/painel-tour";
import { getServicoIcon } from "@/lib/servico-icons";
import { resolveTenantHref } from "@/lib/tenant-href";
import { BotoesDoDia } from "@/components/tenant/painel-agenda-acoes";
import { MetaProgresso } from "@/components/tenant/meta-progresso";
import { MetaCriarModal } from "@/components/tenant/metas-caixinha";
import { modelosDeMeta } from "@/lib/metas-modelos";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
import { toast } from "sonner";

/**
 * Dashboard do pet shop e da estética no mesmo layout da barbearia: card
 * principal com a saudação, os números e o dia; "Cresça" com os módulos
 * desligados; card lateral com os insights. Cada bloco só aparece com o
 * módulo dele ligado.
 */
export function PainelPet({
  basePath,
  tenantSlug,
  nome,
  clima,
  data,
  modulosAtivos,
  proximoPasso,
  tour,
  textoNegocio,
  configuracao,
  lateral,
  norte,
  catalogo = MODULOS_PET,
  textos = TEXTOS_PET,
  hotel = false,
  subSegmento = null,
}: {
  basePath: string;
  tenantSlug: string;
  nome: string;
  clima: PainelClima;
  data: PainelPetData;
  modulosAtivos: readonly ModuloId[];
  /** Primeiro passo pendente da configuração (horário, equipe, serviços...). */
  proximoPasso: PainelPasso | null;
  tour?: { unidadeId: string; passos: PainelTourPasso[]; final: PainelTourFinal };
  /** "seu pet shop", "seu hotel"... */
  textoNegocio: string;
  /** Card "falta pouco" (configuração rápida), no lugar do passo a passo. */
  configuracao?: ReactNode;
  /** Topo da coluna da direita (ex.: "Seu site está no ar"). */
  lateral?: ReactNode;
  /** Norte dos chefes: entra no lugar da Dica da Vellum IA. */
  norte?: ReactNode;
  /** Módulos do nicho (padrão: pet shop). */
  catalogo?: readonly Modulo[];
  textos?: TextosPainelNicho;
  /** Hotel/creche: "Novo agendamento" abre a reserva. */
  hotel?: boolean;
  /** Modelos de meta do subsegmento (banho, hotel, walker, estética). */
  subSegmento?: string | null;
}) {
  const [criarMeta, setCriarMeta] = useState(false);
  const nichoPainel = catalogo === MODULOS_PET ? "PETSHOP" : "ESTETICA";
  const router = useRouter();
  const [ativando, setAtivando] = useState<string | null>(null);
  const [, start] = useTransition();
  const ligado = (id: ModuloId) => modulosAtivos.includes(id);
  const desligados = catalogo.filter((m) => !ligado(m.id));
  const href = (subpath: string) => resolveTenantHref(basePath, subpath);
  const { dinheiro } = data;

  function ativar(m: Modulo) {
    setAtivando(m.id);
    start(async () => {
      const r = await alternarModulo(tenantSlug, m.id, true);
      setAtivando(null);
      if (!r.success) {
        toast.error(r.message);
        return;
      }
      toast.success(r.message);
      router.push(href(m.subpath));
    });
  }

  const acaoPrincipal = (
    <BotoesDoDia
      tenantSlug={tenantSlug}
      comAgenda={ligado("agenda") || hotel}
      comFila={ligado("atendimentos")}
      hotel={hotel}
    />
  );

  return (
    <main className="painel-page text-base">
      {tour ? (
        <PainelTour
          tenantSlug={tenantSlug}
          unidadeId={tour.unidadeId}
          passos={tour.passos}
          final={tour.final}
        />
      ) : null}
      <SaudacaoTopo nome={nome} clima={clima} acoes={acaoPrincipal} />

      <PanelGrid
        lateral={
          <>
            {lateral}
            {dinheiro.meta ? (
              <MetaProgresso
                tenantSlug={tenantSlug}
                meta={dinheiro.meta}
                compacto
                metasHref={href("/metas")}
              />
            ) : (
              <Panel
                title="Meta"
                footer={
                  <button type="button" onClick={() => setCriarMeta(true)} className="text-sm font-semibold text-foreground underline-offset-4 hover:underline">
                    Criar meta →
                  </button>
                }
              >
                <p className="text-[15px] leading-relaxed text-foreground">
                  {modelosDeMeta(nichoPainel, subSegmento)
                    .slice(0, 2)
                    .map((m) => m.nome)
                    .join(", ")}
                  … diga quanto custa e o Vellum IA mostra quanto separar por semana.
                </p>
              </Panel>
            )}
            <div data-tour="espelho" className="space-y-6">
              {data.insights.map((insight) => (
                <Panel
                  key={insight.id}
                  title={
                    <span className="flex items-center gap-2">
                      <span aria-hidden>{insight.icone}</span>
                      Atenção
                    </span>
                  }
                  action={
                    <Link
                      href={href(insight.href)}
                      className="text-sm font-medium text-foreground underline-offset-4 hover:underline"
                    >
                      {insight.cta ?? "Ver pets →"}
                    </Link>
                  }
                >
                  <p className="text-[15px] leading-relaxed text-foreground">{insight.texto}</p>
                </Panel>
              ))}
              {norte ? null : (
                <Panel title="Dica da Vellum IA">
                  <p className="text-[15px] leading-relaxed text-foreground">
                    {dinheiro.dica.texto}
                  </p>
                </Panel>
              )}
            </div>
          </>
        }
      >
        {proximoPasso ? (
          <div
            data-tour="primeiros-passos"
            role="region"
            aria-label="Próximo passo da configuração"
            className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4 sm:flex-row sm:items-center sm:gap-4"
          >
            <span className="hidden shrink-0 text-[40px] leading-none sm:block" aria-hidden>
              {textos.emojiPasso}
            </span>
            <div className="min-w-0 sm:flex-1">
              <p className="text-base font-bold leading-snug text-foreground sm:text-lg">
                {proximoPasso.titulo}
              </p>
              <p className="mt-0.5 text-sm text-aco">{proximoPasso.descricao}</p>
            </div>
            <Link
              href={proximoPasso.href}
              target={proximoPasso.externo ? "_blank" : undefined}
              rel={proximoPasso.externo ? "noopener noreferrer" : undefined}
              className="plataforma-btn-coral h-10 shrink-0 px-4 text-sm max-sm:w-full"
            >
              {proximoPasso.cta}
            </Link>
          </div>
        ) : null}

        {norte}

        {configuracao}

        <PendenciasAvisos basePath={basePath} pendencias={data.pendencias} />

        {data.kpis.length > 0 ? (
          <div data-tour="resumo">
            <KpiFaixa
              itens={data.kpis.map((kpi) => ({
                rotulo: kpi.rotulo,
                valor: kpi.valor,
                apoio: kpi.detalhe,
                icone: getServicoIcon(kpi.icone)?.svg,
                href: href(kpi.href),
              }))}
            />
          </div>
        ) : null}

        {ligado("financeiro") ? (
          <Panel title="Receita">
            <ReceitaNumeros data={dinheiro} />
          </Panel>
        ) : null}

        <Panel
          title="Hoje"
          padded={false}
        >
          <ItensHoje tenantSlug={tenantSlug} itens={dinheiro.itensHoje} vazio={textos.vazioHoje} nicho={catalogo === MODULOS_PET ? "PETSHOP" : "ESTETICA"} />
        </Panel>

        <CrescaCard
          titulo={`Cresça ${textoNegocio}`}
          desligados={desligados}
          ativando={ativando}
          onAtivar={ativar}
        />
      </PanelGrid>
      {criarMeta ? (
        <MetaCriarModal
          tenantSlug={tenantSlug}
          ritmoDiario={0}
          nicho={nichoPainel}
          subSegmento={subSegmento}
          onClose={() => setCriarMeta(false)}
        />
      ) : null}
    </main>
  );
}
