import { StoreLandingShell } from "@/components/store/store-landing-shell";
import { WhatsappFloatButton } from "@/components/tenant-public/whatsapp-float-button";
import { UnidadeFloatWidget } from "@/components/tenant-public/unidade-float-widget";
import { TemaClassico } from "@/components/tenant-public/temas/tema-classico";
import { TemaCraft } from "@/components/tenant-public/temas/tema-craft";
import { TemaHeritage } from "@/components/tenant-public/temas/tema-heritage";
import { TemaPortrait } from "@/components/tenant-public/temas/tema-portrait";
import { TemaPremium } from "@/components/tenant-public/temas/tema-premium";
import { TemaPrestige } from "@/components/tenant-public/temas/tema-prestige";
import { TemaSpeakeasy } from "@/components/tenant-public/temas/tema-speakeasy";
import { TemaStreet } from "@/components/tenant-public/temas/tema-street";
import { TemaStudio } from "@/components/tenant-public/temas/tema-studio";
import { TemaVintage } from "@/components/tenant-public/temas/tema-vintage";
import { TemaEstetica } from "@/components/tenant-public/temas/estetica/tema-estetica";
import { TemaEsteticaNudeNatural } from "@/components/tenant-public/temas/estetica/tema-nude-natural";
import { TemaEsteticaBlack } from "@/components/tenant-public/temas/estetica/tema-black";
import { TemaEsteticaLavanda } from "@/components/tenant-public/temas/estetica/tema-lavanda";
import type { TenantPublicPageProps } from "@/components/tenant-public/types";
import { isNichoPetshop } from "@/lib/nicho";
import { UnidadeSeletorPublic } from "@/components/tenant-public/unidade-seletor-public";
import {
  getAccentTextColor,
  resolveStoreAccent,
} from "@/lib/store-accent";
import {
  getClassicoCssVars,
  getEsteticaTemaCssVars,
  getTenantPaleta,
  getTenantPaletaCssVars,
  isTemaEsteticaSlug,
  resolvePaletaSlug,
  resolveTemaSlug,
  type TemaSlug,
} from "@/lib/tenant-site-themes";
import type { ComponentType, CSSProperties, ReactNode } from "react";

const TEMA_COMPONENTS: Record<TemaSlug, ComponentType<TenantPublicPageProps>> = {
  classico: TemaClassico,
  premium: TemaPremium,
  vintage: TemaVintage,
  speakeasy: TemaSpeakeasy,
  heritage: TemaHeritage,
  studio: TemaStudio,
  craft: TemaCraft,
  portrait: TemaPortrait,
  prestige: TemaPrestige,
  street: TemaStreet,
  "rosa-quartzo": TemaEstetica,
  "nude-natural": TemaEsteticaNudeNatural,
  black: TemaEsteticaBlack,
  lavanda: TemaEsteticaLavanda,
};

/** Structural theme colors. Accent is applied last via corAccent / paleta. */
const TEMA_PALETTE_OVERRIDES: Partial<Record<TemaSlug, CSSProperties>> = {
  premium: {
    "--bg": "#080808",
    "--text": "#F0EDE8",
    "--background": "#080808",
    "--foreground": "#F0EDE8",
    "--muted": "rgba(240, 237, 232, 0.45)",
    "--border": "rgba(240, 237, 232, 0.08)",
    "--surface": "#111111",
  } as CSSProperties,
  vintage: {
    "--bg": "#1A1209",
    "--text": "#FAF5E8",
    "--background": "#1A1209",
    "--foreground": "#FAF5E8",
    "--muted": "rgba(250, 245, 232, 0.6)",
    "--border": "rgba(245, 237, 216, 0.12)",
    "--surface": "#241810",
  } as CSSProperties,
  speakeasy: {
    "--bg": "#0E0D0B",
    "--text": "#F0EDE8",
    "--background": "#0E0D0B",
    "--foreground": "#F0EDE8",
    "--muted": "rgba(240, 237, 232, 0.45)",
    "--border": "rgba(201, 162, 75, 0.15)",
    "--surface": "#2B1D14",
  } as CSSProperties,
  heritage: {
    "--bg": "#F5F0E6",
    "--text": "#1a1a1a",
    "--background": "#F5F0E6",
    "--foreground": "#1a1a1a",
    "--muted": "#6B6555",
    "--border": "#D5CFC0",
    "--surface": "#EDE8DC",
    "--store-bg": "#F5F0E6",
    "--store-bg-alt": "#EDE8DC",
    "--store-card": "#FFFFFF",
    "--store-text": "#1a1a1a",
    "--store-text-muted": "#6B6555",
    "--store-border": "#D5CFC0",
  } as CSSProperties,
  studio: {
    "--bg": "#FAFAF8",
    "--text": "#1a1a1a",
    "--background": "#FAFAF8",
    "--foreground": "#1a1a1a",
    "--muted": "#666666",
    "--border": "#E5E3DE",
    "--surface": "#F2F1EE",
    "--store-bg": "#FAFAF8",
    "--store-bg-alt": "#F2F1EE",
    "--store-card": "#FFFFFF",
    "--store-text": "#1a1a1a",
    "--store-text-muted": "#666666",
    "--store-border": "#E5E3DE",
    "--store-primary": "#1B5E3B",
  } as CSSProperties,
  craft: {
    "--bg": "#0a0a0a",
    "--text": "#F0F0F0",
    "--background": "#0a0a0a",
    "--foreground": "#F0F0F0",
    "--muted": "#888888",
    "--border": "#2a2a2a",
    "--surface": "#141414",
    "--store-bg": "#0a0a0a",
    "--store-bg-alt": "#141414",
    "--store-card": "#1a1a1a",
    "--store-text": "#F0F0F0",
    "--store-text-muted": "#888888",
    "--store-border": "#2a2a2a",
  } as CSSProperties,
  portrait: {
    "--bg": "#F5F0E6",
    "--text": "#2A3020",
    "--background": "#F5F0E6",
    "--foreground": "#2A3020",
    "--muted": "#6B7055",
    "--border": "#D0C8B0",
    "--surface": "#EDE8DA",
    "--store-bg": "#F5F0E6",
    "--store-bg-alt": "#EDE8DA",
    "--store-card": "#FFFFFF",
    "--store-text": "#2A3020",
    "--store-text-muted": "#6B7055",
    "--store-border": "#D0C8B0",
  } as CSSProperties,
  prestige: {
    "--bg": "#111111",
    "--text": "#F0E6D0",
    "--background": "#111111",
    "--foreground": "#F0E6D0",
    "--muted": "#8A8070",
    "--border": "#2C2820",
    "--surface": "#1a1a1a",
    "--store-bg": "#111111",
    "--store-bg-alt": "#1a1a1a",
    "--store-card": "#1E1E1E",
    "--store-text": "#F0E6D0",
    "--store-text-muted": "#8A8070",
    "--store-border": "#2C2820",
  } as CSSProperties,
  street: {
    "--bg": "#0C0C0C",
    "--text": "#F0F0F0",
    "--background": "#0C0C0C",
    "--foreground": "#F0F0F0",
    "--muted": "#888888",
    "--border": "#333333",
    "--surface": "#161616",
    "--store-bg": "#0C0C0C",
    "--store-bg-alt": "#161616",
    "--store-card": "#1a1a1a",
    "--store-text": "#F0F0F0",
    "--store-text-muted": "#888888",
    "--store-border": "#333333",
    "--store-accent-secondary": "#FF3B30",
  } as CSSProperties,
};

const TEMA_DEFAULT_ACCENT: Record<TemaSlug, string> = {
  classico: "#D4A04E",
  premium: "#D4A04E",
  vintage: "#D4A04E",
  speakeasy: "#C9A24B",
  heritage: "#C4A265",
  studio: "#E8652E",
  craft: "#C9A24B",
  portrait: "#C9945A",
  prestige: "#C9A24B",
  street: "#CCFF00",
  "rosa-quartzo": "#E8A0BF",
  "nude-natural": "#C4956A",
  black: "#D4AF37",
  lavanda: "#9B8EC4",
};

function getTemaRootStyle(
  temaSlug: TemaSlug,
  paletaSlug: ReturnType<typeof resolvePaletaSlug>,
  corAccent: string | null | undefined,
  classico: { paleta?: string | null; baseClara?: boolean },
): CSSProperties {
  // Clássico: tokens calculados da paleta. As janelas (agendamento,
  // profissional, avaliações) copiam essas variáveis do host.
  if (temaSlug === "classico") {
    return getClassicoCssVars(classico.paleta, corAccent, classico.baseClara);
  }

  const paleta = getTenantPaleta(paletaSlug);
  const fallbackAccent =
    temaSlug === "premium" || temaSlug === "vintage"
      ? paleta.accent
      : TEMA_DEFAULT_ACCENT[temaSlug];
  const accent = resolveStoreAccent(corAccent, fallbackAccent);
  const accentText = getAccentTextColor(accent);
  const temaPalette = isTemaEsteticaSlug(temaSlug)
    ? getEsteticaTemaCssVars(temaSlug)
    : TEMA_PALETTE_OVERRIDES[temaSlug];

  return {
    ...getTenantPaletaCssVars(paletaSlug),
    ...temaPalette,
    // Accent always wins last so custom color / paleta actually applies.
    "--accent": accent,
    "--store-accent": accent,
    "--store-accent-text": accentText,
    "--accent-hover": `color-mix(in srgb, ${accent} 80%, ${accentText})`,
    "--accent-light": `color-mix(in srgb, ${accent} 15%, transparent)`,
  } as CSSProperties;
}

export function BarbeariaPublicPage(props: TenantPublicPageProps) {
  const temaSlug = resolveTemaSlug(props.temaSlug, props.unidadeNicho);
  const paletaSlug = resolvePaletaSlug(props.paletaSlug);
  const TemaComponent = TEMA_COMPONENTS[temaSlug];
  const rootStyle = getTemaRootStyle(temaSlug, paletaSlug, props.corAccent, {
    paleta: props.paletaClassico,
    baseClara: props.baseClara,
  });

  const mostrarSeletor =
    props.unidadesDisponiveis &&
    props.unidadesDisponiveis.length > 1 &&
    !props.unidadeAtivaId;

  if (mostrarSeletor) {
    return (
      <UnidadeSeletorPublic
        unidades={props.unidadesDisponiveis!}
        nomeRede={props.nome}
        logoUrl={props.logoRede}
        corAccent={props.corAccent}
      />
    );
  }

  // Só entra na vitrine o que o tenant marcou (a página já resolve o fallback
  // para as fotos do hero). Nunca a galeria inteira do segmento.
  const galeria = props.galeriaFotos ?? [];

  // O Clássico tem barra inferior própria e WhatsApp no header.
  const temBarraPropria = temaSlug === "classico";

  const chrome = (
    <>
      <TemaComponent {...props} />
      {/* Clássico: seletor de unidade no header (não cobre a faixa de status). */}
      {!temBarraPropria && props.unidadeAtivaId && (props.unidadesDisponiveis?.length ?? 0) > 1 ? (
        <UnidadeFloatWidget
          unidadeNome={props.nome}
          unidadeNicho={props.unidadeNicho ?? "BARBEARIA"}
          logo={props.logo}
          cidade={
            props.unidadesDisponiveis?.find((u) => u.id === props.unidadeAtivaId)
              ?.cidade ?? null
          }
          endereco={props.endereco}
          horarioFuncionamento={props.horarioFuncionamento}
          painelPath={props.painelPath ?? "/painel"}
          unidadeAtivaId={props.unidadeAtivaId}
          unidadesDisponiveis={props.unidadesDisponiveis}
        />
      ) : null}
    </>
  );

  const body: ReactNode =
    props.tenantSlug ? (
      <StoreLandingShell
        slug={props.tenantSlug}
        unidadeId={props.unidadeAtivaId}
        nicho={props.unidadeNicho}
        subSegmento={props.unidadeSubSegmento}
        nomeNegocio={props.nome}
        telefone={props.telefone}
        mostrarWhatsapp={props.mostrarWhatsapp}
        servicos={props.servicos}
        profissionais={props.profissionais}
        produtos={props.produtos}
        avaliacoes={props.avaliacoes}
        faqs={props.faqs}
        galeria={galeria}
        semBotoesFlutuantes={temBarraPropria}
        agendamentoProprio={temBarraPropria && !isNichoPetshop(props.unidadeNicho)}
        agendaAberta={props.agendaAberta}
        whatsappAgendamento={props.whatsappAgendamento}
        statusFuncionamento={props.funcionamento?.status ?? null}
      >
        {chrome}
      </StoreLandingShell>
    ) : (
      <>
        {chrome}
        {props.mostrarWhatsapp && props.telefone && !temBarraPropria ? (
          <WhatsappFloatButton
            telefone={props.telefone}
            nomeBarbearia={props.nome}
          />
        ) : null}
      </>
    );

  return (
    <div
      data-tema-store={temaSlug}
      className="min-h-full bg-[var(--bg)] text-[var(--text)]"
      style={rootStyle}
    >
      {body}
    </div>
  );
}

export type { TenantPublicPageProps } from "@/components/tenant-public/types";
