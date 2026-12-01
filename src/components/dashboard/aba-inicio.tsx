"use client";

import { HeroResumoBilling } from "@/components/dashboard/hero-resumo-billing";
import { PremiumCard, PremiumPageCard } from "@/components/ui/premium-card";
import { PageHeader } from "@/components/ui/page-header";
import { PainelWeatherIcon } from "@/components/tenant/painel-weather-icon";
import type { ApresentacaoBillingUi } from "@/lib/apresentacao-billing";
import type { ContaNavFlags } from "@/lib/conta-nav-flags";
import { cn } from "@/lib/cn";
import {
  getSaudacaoPorHorario,
  isDiaPorHorarioLocal,
} from "@/lib/painel-greeting";
import { dedupeAsync } from "@/lib/dedupe-async";
import type { PainelClima } from "@/lib/painel-clima";
import { BadgeSubSegmento } from "@/components/dashboard/badge-sub-segmento";
import { NichoIcon } from "@/components/tenant-public/nicho-icon";
import {
  agruparUnidadesPorSubdominio,
  enderecoPublico,
  urlPublicaUnidade,
} from "@/lib/unidade-endereco";
import { CloudOff, ExternalLink, Globe, Lock, MapPin, Settings } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

const CLIENT_CLIMA_TTL_MS = 60_000;
const CLIENT_UNIDADES_TTL_MS = 30_000;

type AccountStatus = "TRIAL" | "ATIVO" | "VENCIDO" | "CANCELADO";

type SubdominioResumo = {
  id: string;
  slug: string;
  nicho: string;
};

type Unidade = {
  id: string;
  nome: string;
  nicho: string;
  subSegmento?: string | null;
  principal: boolean;
  ativa: boolean;
  createdAt: string;
  subdominioId: string | null;
  subdominio: SubdominioResumo | null;
  dominioProprio?: string | null;
  dicaSitePublicoVistaEm?: string | null;
};

const NICHO_LABELS: Record<string, string> = {
  BARBEARIA: "Barbearia",
  ACADEMIA: "Academia",
  PETSHOP: "Pet shop",
  ESTETICA: "Estética",
};

export type AbaInicioProps = {
  accountStatus: AccountStatus;
  nomeUsuario: string;
  dataRenovacao: string | null;
  valorMensal: number;
  account: {
    id: string;
    slugPrincipal: string;
    nome?: string;
    nomeConta?: string;
  };
  tenantUrl: string;
  cidade: string | null;
  estado: string | null;
  /** Apresentação por última ação — pinta o resumo do topo. */
  apresentacao: ApresentacaoBillingUi;
  nomePlanoExibicao?: string | null;
  metodoPagamento?: "CARTAO" | "PIX" | "BOLETO" | null;
  acessoUnidadePermitido?: boolean;
  mensagemBloqueioUnidade?: string | null;
  navFlags?: ContaNavFlags;
  onIrParaUnidades: () => void;
  onIrParaPlano: () => void;
  onIrParaDadosPessoais: () => void;
};

type GrupoUnidadesSite = {
  chave: string;
  slug: string | null;
  dominioProprio: string | null;
  unidades: Unidade[];
};

function StatusUnidade({
  acessoBloqueado,
  ativa,
  className,
}: {
  acessoBloqueado: boolean;
  ativa: boolean;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center gap-2", className)}>
      {acessoBloqueado ? (
        <Lock className="h-4 w-4 text-muted" aria-hidden />
      ) : (
        <span
          className={cn(
            "inline-flex h-2.5 w-2.5 rounded-full",
            ativa ? "bg-emerald-500" : "bg-red-500",
          )}
        />
      )}
      <span className="text-sm text-muted">
        {acessoBloqueado ? "Bloqueada" : ativa ? "Ativa" : "Inativa"}
      </span>
    </div>
  );
}

function AcoesUnidade({
  unidade,
  href,
  acessoBloqueado,
  textoBloqueio,
  ctaBloqueio,
  onIrParaPlano,
  onIrParaUnidades,
  destaque = false,
}: {
  unidade: Unidade;
  href: string;
  acessoBloqueado: boolean;
  textoBloqueio: string;
  ctaBloqueio: string;
  onIrParaPlano: () => void;
  onIrParaUnidades: () => void;
  destaque?: boolean;
}) {
  return (
    <>
      {acessoBloqueado ? (
        <p className="text-sm leading-relaxed text-muted">{textoBloqueio}</p>
      ) : null}
      <div className={cn("flex items-center gap-2", destaque && "w-full sm:w-auto")}>
        {acessoBloqueado ? (
          <button
            type="button"
            onClick={onIrParaPlano}
            className={cn(
              "flex-1 rounded-lg border border-[var(--accent-servicos)]/30 bg-[var(--accent-servicos)]/5 px-3 py-2 text-center text-sm font-medium text-[var(--accent-servicos)] transition hover:bg-[var(--accent-servicos)]/10",
              destaque && "min-h-12 px-5 text-base",
            )}
          >
            {ctaBloqueio}
          </button>
        ) : (
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Acessar ${unidade.nome}`}
            data-tour="acessar-unidade"
            className={cn(
              "flex flex-1 items-center justify-center gap-2 rounded-lg border border-border px-3 py-2 text-center text-sm font-medium text-foreground transition hover:border-[var(--accent-servicos)] hover:text-[var(--accent-servicos)]",
              destaque &&
                "min-h-12 rounded-xl border-transparent bg-[var(--accent-servicos)] px-5 text-base font-semibold text-white hover:border-transparent hover:text-white hover:opacity-90",
            )}
          >
            Acessar
            {destaque ? <ExternalLink className="h-4 w-4" aria-hidden /> : null}
          </a>
        )}
        <button
          type="button"
          onClick={onIrParaUnidades}
          className={cn(
            "rounded-lg border border-border p-2 text-muted transition hover:border-[var(--accent-servicos)] hover:text-[var(--accent-servicos)]",
            destaque && "min-h-12 min-w-12",
          )}
          aria-label={`Gerenciar ${unidade.nome}`}
          title="Gerenciar na aba Unidades"
        >
          <Settings className={destaque ? "h-5 w-5" : "h-4 w-4"} aria-hidden />
        </button>
      </div>
    </>
  );
}

function CardGrupoUnidades({
  grupo,
  acessoBloqueado,
  textoBloqueio,
  ctaBloqueio,
  onIrParaPlano,
  onIrParaUnidades,
  account,
  tenantUrl,
}: {
  grupo: GrupoUnidadesSite;
  acessoBloqueado: boolean;
  textoBloqueio: string;
  ctaBloqueio: string;
  onIrParaPlano: () => void;
  onIrParaUnidades: () => void;
  account: { slugPrincipal: string };
  tenantUrl: string;
}) {
  const n = grupo.unidades.length;
  const endereco = enderecoPublico({
    slug: grupo.slug,
    dominioProprio: grupo.dominioProprio,
  });
  const headingId = `grupo-site-${grupo.chave}`;

  return (
    <PremiumCard
      context="servicos"
      className="relative sm:col-span-2"
      aria-labelledby={headingId}
    >
      <div className="rounded-2xl border-2 border-[var(--accent-servicos)]/35 bg-[var(--accent-servicos)]/10 px-4 py-4 sm:px-5">
        <div className="flex items-start gap-4">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent-servicos)] text-white">
            <Globe className="h-7 w-7" aria-hidden />
          </span>
          <div className="min-w-0">
            <p
              id={headingId}
              className="text-sm font-bold uppercase tracking-wide text-[var(--accent-servicos)]"
            >
              Mesmo endereço · {n} unidades
            </p>
            <p className="mt-1 break-all font-mono text-lg font-bold text-foreground sm:text-xl">
              {endereco.primario}
            </p>
            {endereco.secundario ? (
              <p className="mt-0.5 text-sm text-muted">{endereco.secundario}</p>
            ) : null}
            <p className="mt-2 text-base leading-relaxed text-foreground/85">
              Estas unidades usam o mesmo site. Toque em Acessar na unidade que
              você quer abrir.
            </p>
          </div>
        </div>
      </div>

      <ul className="relative mt-4 space-y-3">
        <span
          className="absolute bottom-10 left-[1.375rem] top-8 hidden w-1 rounded-full bg-[var(--accent-servicos)]/25 sm:block"
          aria-hidden
        />
        {grupo.unidades.map((unidade, index) => (
          <li key={unidade.id}>
            <div className="flex flex-col gap-4 rounded-2xl border-2 border-border bg-background p-4 sm:flex-row sm:items-center sm:gap-5">
              <div className="flex min-w-0 flex-1 items-center gap-4">
                <span className="relative z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--accent-servicos)] text-lg font-bold text-white">
                  {index + 1}
                </span>
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent-servicos)]/10 text-[var(--accent-servicos)]">
                  <NichoIcon nicho={unidade.nicho} className="h-8 w-8" />
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="font-display text-xl font-bold text-foreground">
                      {unidade.nome}
                    </h4>
                    {unidade.principal ? (
                      <span className="rounded-full bg-[var(--accent-servicos)]/10 px-2 py-0.5 text-xs font-medium text-[var(--accent-servicos)]">
                        Principal
                      </span>
                    ) : null}
                    <BadgeSubSegmento
                      nicho={unidade.nicho}
                      subSegmento={unidade.subSegmento}
                      className="bg-[var(--accent-servicos)]/10 text-[var(--accent-servicos)]"
                    />
                  </div>
                  <StatusUnidade
                    acessoBloqueado={acessoBloqueado}
                    ativa={unidade.ativa}
                    className="mt-1"
                  />
                </div>
              </div>
              <div className="w-full sm:w-auto sm:min-w-[14rem]">
                <AcoesUnidade
                  unidade={unidade}
                  href={urlPublicaUnidade({
                    slug: unidade.subdominio?.slug ?? grupo.slug,
                    dominioProprio:
                      grupo.dominioProprio ?? unidade.dominioProprio,
                    slugPrincipal: account.slugPrincipal,
                    tenantUrl,
                    unidadeId: unidade.id,
                    boasVindas: !unidade.dicaSitePublicoVistaEm,
                  })}
                  acessoBloqueado={acessoBloqueado}
                  textoBloqueio={textoBloqueio}
                  ctaBloqueio={ctaBloqueio}
                  onIrParaPlano={onIrParaPlano}
                  onIrParaUnidades={onIrParaUnidades}
                  destaque
                />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </PremiumCard>
  );
}

function DashboardClimaPanel({
  temEndereco,
  clima,
  carregando,
  isDay,
  onConfigurar,
}: {
  temEndereco: boolean;
  clima: PainelClima | null;
  carregando: boolean;
  isDay: boolean;
  onConfigurar: () => void;
}) {
  if (!temEndereco) {
    return (
      <div className="dashboard-welcome-clima flex h-full flex-col justify-center gap-3 p-5">
        <div className="flex items-start gap-3">
          <MapPin
            className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent-servicos)]"
            aria-hidden
          />
          <div className="min-w-0 space-y-3">
            <p className="text-sm leading-relaxed text-muted">
              Informe cidade e estado em Faturamento para ver o clima local.
            </p>
            <button
              type="button"
              onClick={onConfigurar}
              className="inline-flex items-center gap-2 rounded-lg border border-[var(--accent-servicos)]/30 bg-[var(--accent-servicos)]/10 px-3 py-2 text-sm font-semibold text-foreground transition hover:border-[var(--accent-servicos)]/50 hover:bg-[var(--accent-servicos)]/15"
            >
              Configure seu endereço
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (carregando || !clima) {
    return (
      <div className="dashboard-welcome-clima flex h-full min-h-[7.5rem] items-center justify-center p-5">
        <p className="text-sm text-muted">Carregando clima…</p>
      </div>
    );
  }

  if (clima.kind === "unavailable" || clima.kind === "unconfigured") {
    return (
      <div className="dashboard-welcome-clima flex h-full flex-col items-center justify-center gap-2 p-5 text-center">
        <CloudOff className="h-8 w-8 text-muted/60" aria-hidden />
        <p className="text-sm text-muted">Clima indisponível no momento</p>
      </div>
    );
  }

  return (
    <div
      className="dashboard-welcome-clima flex h-full items-center p-5"
      aria-label={`Clima em ${clima.cidade}: ${clima.temperatura} graus, ${clima.condicao}`}
    >
      <div className="dashboard-welcome-clima__row flex w-full items-center gap-4">
        <div className="dashboard-welcome-clima__icon shrink-0" aria-hidden>
          <PainelWeatherIcon
            weatherCode={clima.weatherCode}
            isDay={isDay}
            className="h-14 w-14 sm:h-16 sm:w-16"
          />
        </div>
        <div className="dashboard-welcome-clima__meta min-w-0">
          <p className="dashboard-welcome-clima__temp font-display font-bold tabular-nums text-foreground">
            {clima.temperatura}°
          </p>
          <p className="dashboard-welcome-clima__condicao mt-0.5 text-sm font-semibold leading-snug text-foreground">
            {clima.condicao}
          </p>
          <p className="dashboard-welcome-clima__local mt-1.5 flex items-center gap-1.5 text-sm">
            <MapPin className="h-3.5 w-3.5 shrink-0 opacity-70" aria-hidden />
            <span className="truncate">{clima.cidade}</span>
          </p>
        </div>
      </div>
    </div>
  );
}

export function AbaInicio({
  accountStatus: _accountStatus,
  nomeUsuario,
  dataRenovacao,
  valorMensal,
  account,
  tenantUrl,
  cidade,
  estado,
  apresentacao,
  nomePlanoExibicao = null,
  metodoPagamento = null,
  acessoUnidadePermitido = true,
  mensagemBloqueioUnidade = null,
  navFlags,
  onIrParaUnidades,
  onIrParaPlano,
  onIrParaDadosPessoais,
}: AbaInicioProps) {
  const acessoBloqueado = !acessoUnidadePermitido;
  const textoBloqueio =
    mensagemBloqueioUnidade?.trim() || "Renove seu plano para acessar";
  const ctaBloqueio =
    textoBloqueio.toLowerCase().includes("checkout")
      ? "Refazer checkout"
      : textoBloqueio.toLowerCase().includes("reativ")
        ? "Reativar plano"
        : "Renove seu plano";
  const [unidades, setUnidades] = useState<Unidade[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [saudacao, setSaudacao] = useState(() => getSaudacaoPorHorario());
  const [isDayLocal, setIsDayLocal] = useState(() => isDiaPorHorarioLocal());
  const [clima, setClima] = useState<PainelClima | null>(null);
  const [climaCarregando, setClimaCarregando] = useState(true);

  const temEndereco = Boolean(cidade?.trim() && estado?.trim());
  const nomeConta =
    account.nomeConta?.trim() || nomeUsuario?.trim() || "bem-vindo";

  useEffect(() => {
    function syncHorarioLocal() {
      setSaudacao(getSaudacaoPorHorario());
      setIsDayLocal(isDiaPorHorarioLocal());
    }

    syncHorarioLocal();
    const intervalId = window.setInterval(syncHorarioLocal, 60_000);
    return () => window.clearInterval(intervalId);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function carregar() {
      try {
        const data = await dedupeAsync(
          "dashboard:unidades",
          async () => {
            const res = await fetch("/api/unidades");
            if (!res.ok) throw new Error("falha ao carregar unidades");
            return res.json() as Promise<{ unidades?: Unidade[] }>;
          },
          { namespace: "client-fetch", ttlMs: CLIENT_UNIDADES_TTL_MS },
        );
        if (!cancelled) {
          setUnidades(data.unidades ?? []);
        }
      } catch {
        if (!cancelled) toast.error("Erro ao carregar unidades.");
      } finally {
        if (!cancelled) setCarregando(false);
      }
    }

    void carregar();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!temEndereco) {
      setClima({ kind: "unconfigured" });
      setClimaCarregando(false);
      return;
    }

    let cancelled = false;
    const cidadeKey = cidade?.trim() ?? "";
    const estadoKey = estado?.trim() ?? "";

    async function carregarClima() {
      setClimaCarregando(true);
      try {
        const params = new URLSearchParams();
        if (cidadeKey) params.set("cidade", cidadeKey);
        if (estadoKey) params.set("estado", estadoKey);
        const qs = params.toString();
        const data = await dedupeAsync(
          `dashboard:clima:${cidadeKey}|${estadoKey}`,
          async () => {
            const res = await fetch(
              `/api/dashboard/clima${qs ? `?${qs}` : ""}`,
            );
            if (!res.ok) {
              return { kind: "unavailable" } as PainelClima;
            }
            return (await res.json()) as PainelClima;
          },
          { namespace: "client-fetch", ttlMs: CLIENT_CLIMA_TTL_MS },
        );
        if (!cancelled) setClima(data);
      } catch {
        if (!cancelled) setClima({ kind: "unavailable" });
      } finally {
        if (!cancelled) setClimaCarregando(false);
      }
    }

    void carregarClima();
    return () => {
      cancelled = true;
    };
  }, [temEndereco, cidade, estado]);

  const nichosEntries = useMemo(() => {
    const grupos = agruparUnidadesPorSubdominio(unidades);
    const acc: Record<string, GrupoUnidadesSite[]> = {};
    for (const grupo of grupos) {
      const nicho =
        (grupo.unidades.find((u) => u.principal) ?? grupo.unidades[0])?.nicho ??
        "OUTRO";
      if (!acc[nicho]) acc[nicho] = [];
      acc[nicho].push(grupo);
    }
    return Object.entries(acc);
  }, [unidades]);

  return (
    <PremiumPageCard context="servicos" aria-label="Início">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(16rem,20rem)] lg:items-stretch lg:gap-8">
        <div className="flex min-w-0 flex-col justify-center gap-2">
          <h1 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            {saudacao}, {nomeConta}
          </h1>
          <p className="text-base text-muted">
            Seja bem-vindo ao painel da sua conta Vellum IA
          </p>
        </div>

        <DashboardClimaPanel
          temEndereco={temEndereco}
          clima={clima}
          carregando={climaCarregando}
          isDay={isDayLocal}
          onConfigurar={onIrParaDadosPessoais}
        />
      </div>

      <div className="mt-6 space-y-4">
        <HeroResumoBilling
          apresentacao={apresentacao}
          valorMensal={valorMensal}
          nomePlano={nomePlanoExibicao}
          dataRenovacao={dataRenovacao}
          metodoPagamento={metodoPagamento}
          onIrParaPlano={onIrParaPlano}
        />

        {apresentacao.modo === "trial" || apresentacao.modo === "sem_plano" ? (
          <div className="flex flex-wrap items-center gap-3">
            <a
              href="/precos"
              className="rounded-xl bg-[var(--accent-servicos)] px-5 py-3 text-sm font-semibold text-white hover:opacity-90"
            >
              Escolher plano
            </a>
          </div>
        ) : apresentacao.modo === "plano_ativo" ? (
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onIrParaPlano}
              className="rounded-xl border border-[var(--accent-servicos)]/25 bg-[var(--accent-servicos)]/5 px-5 py-3 text-sm font-semibold text-foreground transition hover:border-[var(--accent-servicos)]/45 hover:bg-[var(--accent-servicos)]/10"
            >
              Ver meu plano
            </button>
          </div>
        ) : null}
      </div>

      {(navFlags?.temNicho ?? true) ? (
      <div className="mt-6">
        <PageHeader
          title="Suas unidades"
          description="O login da sua unidade é o mesmo desta conta — seu e-mail e senha."
        />

        <div className="mt-6">
          {carregando ? (
            <p className="text-sm text-muted">Carregando unidades…</p>
          ) : nichosEntries.length === 0 ? (
            <div className="flex flex-col items-center py-10 text-center">
              <p className="text-base font-medium text-foreground">
                Você ainda não tem nenhuma unidade
              </p>
              <p className="mt-2 text-sm text-muted">
                Crie a primeira unidade para começar a usar o sistema.
              </p>
              <button
                type="button"
                onClick={onIrParaUnidades}
                className="mt-6 rounded-xl bg-[var(--accent-servicos)] px-5 py-3 text-sm font-semibold text-white hover:opacity-90"
              >
                Criar unidade
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {nichosEntries.map(([nichoKey, grupos]) => {
                const totalUnidades = grupos.reduce(
                  (soma, grupo) => soma + grupo.unidades.length,
                  0,
                );
                return (
                <div key={nichoKey}>
                  <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-muted">
                    {NICHO_LABELS[nichoKey] ?? nichoKey} ({totalUnidades})
                  </p>
                  <div className="grid gap-4 sm:grid-cols-2">
                    {grupos.map((grupo) => {
                      if (grupo.unidades.length > 1) {
                        return (
                          <CardGrupoUnidades
                            key={grupo.chave}
                            grupo={grupo}
                            acessoBloqueado={acessoBloqueado}
                            textoBloqueio={textoBloqueio}
                            ctaBloqueio={ctaBloqueio}
                            onIrParaPlano={onIrParaPlano}
                            onIrParaUnidades={onIrParaUnidades}
                            account={account}
                            tenantUrl={tenantUrl}
                          />
                        );
                      }

                      const unidade = grupo.unidades[0];
                      if (!unidade) return null;

                      return (
                      <PremiumCard
                        key={unidade.id}
                        context="servicos"
                        hoverable
                        className="relative"
                      >
                        {unidade.principal ? (
                          <span className="absolute right-4 top-4 rounded-full bg-[var(--accent-servicos)]/10 px-2 py-0.5 text-xs font-medium text-[var(--accent-servicos)]">
                            Principal
                          </span>
                        ) : null}
                        <p className="text-xs font-medium uppercase tracking-widest text-muted">
                          {NICHO_LABELS[unidade.nicho] ?? unidade.nicho}
                        </p>
                        <BadgeSubSegmento
                          nicho={unidade.nicho}
                          subSegmento={unidade.subSegmento}
                          className="mt-1 bg-[var(--accent-servicos)]/10 text-[var(--accent-servicos)]"
                        />
                        <h4 className="mt-2 font-display text-lg font-bold text-foreground">
                          {unidade.nome}
                        </h4>
                        {(() => {
                          const endereco = enderecoPublico({
                            slug: unidade.subdominio?.slug,
                            dominioProprio: unidade.dominioProprio,
                          });
                          return (
                            <div className="mt-1">
                              <p className="text-sm text-muted">
                                {endereco.primario}
                              </p>
                              {endereco.secundario ? (
                                <p className="text-xs text-muted">
                                  {endereco.secundario}
                                </p>
                              ) : null}
                            </div>
                          );
                        })()}
                        <div className="mt-4 flex items-center gap-2">
                          {acessoBloqueado ? (
                            <Lock
                              className="h-3.5 w-3.5 text-muted"
                              aria-hidden
                            />
                          ) : (
                            <span
                              className={cn(
                                "inline-flex h-2 w-2 rounded-full",
                                unidade.ativa
                                  ? "bg-emerald-500"
                                  : "bg-red-500",
                              )}
                            />
                          )}
                          <span className="text-xs text-muted">
                            {acessoBloqueado
                              ? "Bloqueada"
                              : unidade.ativa
                                ? "Ativa"
                                : "Inativa"}
                          </span>
                        </div>
                        {acessoBloqueado ? (
                          <p className="mt-3 text-xs leading-relaxed text-muted">
                            {textoBloqueio}
                          </p>
                        ) : null}
                        <div className="mt-4 flex items-center gap-2">
                          {acessoBloqueado ? (
                            <button
                              type="button"
                              onClick={onIrParaPlano}
                              className="flex-1 rounded-lg border border-[var(--accent-servicos)]/30 bg-[var(--accent-servicos)]/5 px-3 py-2 text-center text-sm font-medium text-[var(--accent-servicos)] transition hover:bg-[var(--accent-servicos)]/10"
                            >
                              {ctaBloqueio}
                            </button>
                          ) : (
                            <a
                              href={urlPublicaUnidade({
                                slug: unidade.subdominio?.slug,
                                dominioProprio: unidade.dominioProprio,
                                slugPrincipal: account.slugPrincipal,
                                tenantUrl,
                                boasVindas: !unidade.dicaSitePublicoVistaEm,
                              })}
                              target="_blank"
                              data-tour="acessar-unidade"
                              rel="noopener noreferrer"
                              className="flex-1 rounded-lg border border-border px-3 py-2 text-center text-sm font-medium text-foreground transition hover:border-[var(--accent-servicos)] hover:text-[var(--accent-servicos)]"
                            >
                              Acessar
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={onIrParaUnidades}
                            className="rounded-lg border border-border p-2 text-muted transition hover:border-[var(--accent-servicos)] hover:text-[var(--accent-servicos)]"
                            aria-label={`Gerenciar ${unidade.nome}`}
                            title="Gerenciar na aba Unidades"
                          >
                            <Settings className="h-4 w-4" aria-hidden />
                          </button>
                        </div>
                      </PremiumCard>
                      );
                    })}
                  </div>
                </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
      ) : null}

      {!navFlags?.temNicho ? (
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <PremiumCard context="servicos">
            <p className="text-[16px] font-semibold text-foreground">
              Conheça nossas soluções
            </p>
            <p className="mt-2 text-[15px] text-muted">
              Agenda, clientes e vitrine para barbearia, estética, academia e pet.
            </p>
            <a
              href="/planos"
              className="mt-4 inline-flex min-h-12 items-center rounded-xl bg-[var(--accent-servicos)] px-4 text-[15px] font-semibold text-white"
            >
              Ver soluções
            </a>
          </PremiumCard>
        </div>
      ) : null}
    </PremiumPageCard>
  );
}
