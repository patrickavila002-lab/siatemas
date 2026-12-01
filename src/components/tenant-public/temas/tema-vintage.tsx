"use client";

import { AgendarCta } from "@/components/store/agendar-cta";
import { ServicoExpandivel } from "@/components/store/servico-expandivel";
import {
  ProfissionalHotspot,
  StoreFaqGaleriaSections,
} from "@/components/store/store-hotspots";
import { PlanosSecao } from "@/components/tenant-public/planos-secao";
import { ProdutosSecao } from "@/components/tenant-public/produtos-secao";
import { PortfolioTrabalhosSecao } from "@/components/tenant-public/portfolio-secao";
import type { TenantPublicPageProps } from "@/components/tenant-public/types";
import { eyebrowPublico, vocabDe } from "@/lib/nicho-vocabulario";
import { textosDoSegmento, tickerDoSegmento } from "@/lib/segmento-textos";
import { RedesSociaisVintage } from "@/components/tenant-public/redes-sociais-vintage";
import { HeroSlideshow } from "@/components/tenant-public/hero-slideshow";
import { resolveHeroPhotos } from "@/lib/hero-effects";
import { formatarDuracao, formatarMoeda } from "@/lib/format";
import { resolverRedesSociaisPublicas } from "@/lib/redes-sociais";
import { getServicoIcon } from "@/lib/servico-icons";
import {
  resolvePaletaSlug,
  type PaletaSlug,
} from "@/lib/tenant-site-themes";
import localFont from "next/font/local";
import Image from "next/image";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ElementType,
  type ReactNode,
} from "react";

const abrilFatface = localFont({
  src: [
    { path: "../../../../public/fonts/abril-fatface/400-normal.woff2", weight: "400", style: "normal" },
  ],
  display: "swap",
});

const dmSerifDisplay = localFont({
  src: [
    { path: "../../../../public/fonts/dm-serif-display/400-normal.woff2", weight: "400", style: "normal" },
  ],
  display: "swap",
});

const lora = localFont({
  src: [
    { path: "../../../../public/fonts/lora/400-normal.woff2", weight: "400", style: "normal" },
    { path: "../../../../public/fonts/lora/600-normal.woff2", weight: "600", style: "normal" },
  ],
  display: "swap",
});

const courierPrime = localFont({
  src: [
    { path: "../../../../public/fonts/courier-prime/400-normal.woff2", weight: "400", style: "normal" },
  ],
  display: "swap",
});

const LeafletMapLazy = dynamic(
  () =>
    import("@/components/maps/leaflet-map").then((module) => ({
      default: module.LeafletMapView,
    })),
  { ssr: false },
);

const ACCENT_BY_PALETA: Record<PaletaSlug, string> = {
  dourado: "#C8922A",
  "azul-royal": "#8B6914",
  "verde-esmeralda": "#6B7C3A",
  bordeaux: "#8B3A3A",
  "roxo-imperial": "#6B4E7A",
};

type RegisterReveal = (el: HTMLElement | null, delay: number) => void;

const ScrollRevealContext = createContext<RegisterReveal | null>(null);

function getThemeVars(paletaSlug: string | null | undefined): CSSProperties {
  const slug = resolvePaletaSlug(paletaSlug);
  const accentVintage = ACCENT_BY_PALETA[slug];

  return {
    "--bg-vintage": "#1A1209",
    "--bg-secondary-vintage": "#241810",
    "--paper": "#F5EDD8",
    "--paper-dark": "#E8D9B8",
    "--ink": "#1A1209",
    "--ink-muted": "#5C4A2A",
    "--border-vintage": "rgba(245,237,216,0.12)",
    "--border-paper": "rgba(90,65,30,0.25)",
    "--warm-white": "#FAF5E8",
    "--warm-white-muted": "rgba(250,245,232,0.6)",
    "--accent-vintage": accentVintage,
    "--accent": accentVintage,
    "--bg": "#1A1209",
    "--text": "#FAF5E8",
    "--background": "#1A1209",
    "--foreground": "#FAF5E8",
    "--surface": "#241810",
  } as CSSProperties;
}

function formatMastheadDate(date: Date) {
  const weekday = date
    .toLocaleDateString("pt-BR", { weekday: "long" })
    .toUpperCase();
  const day = date.getDate();
  const month = date.toLocaleDateString("pt-BR", { month: "long" }).toUpperCase();
  const year = date.getFullYear();
  return `${weekday}, ${day} DE ${month} DE ${year}`;
}

function formatLetterDate(date: Date) {
  const day = date.getDate();
  const month = date.toLocaleDateString("pt-BR", { month: "long" });
  const capitalizedMonth = month.charAt(0).toUpperCase() + month.slice(1);
  const year = date.getFullYear();
  return `${day} de ${capitalizedMonth} de ${year}`;
}

function formatPostmarkDate(date: Date) {
  return date
    .toLocaleDateString("en-US", { month: "short", year: "numeric" })
    .toUpperCase()
    .replace(".", "");
}

function resolveCity(
  endereco: string | null,
  enderecoFormatado: string | null,
) {
  const raw = enderecoFormatado ?? endereco;
  if (!raw) return "";

  const parts = raw.split(",").map((part) => part.trim());
  return parts.length >= 2 ? parts[parts.length - 2] : parts[0];
}

function getSubheadline(sobre: string, fallback: string) {
  if (!sobre.trim()) {
    return fallback;
  }
  const firstLine = sobre.split("\n")[0].trim();
  return firstLine;
}

function VintageScrollRevealProvider({ children }: { children: ReactNode }) {
  const observerRef = useRef<IntersectionObserver | null>(null);
  const pendingRef = useRef<HTMLElement[]>([]);
  const reducedMotionRef = useRef(false);

  useEffect(() => {
    reducedMotionRef.current = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (reducedMotionRef.current) {
      for (const el of pendingRef.current) {
        el.classList.add("vn-reveal-visible");
      }
      pendingRef.current = [];
      return;
    }

    observerRef.current = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("vn-reveal-visible");
            observerRef.current?.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.1 },
    );

    for (const el of pendingRef.current) {
      observerRef.current.observe(el);
    }
    pendingRef.current = [];

    return () => observerRef.current?.disconnect();
  }, []);

  const register = useCallback<RegisterReveal>((el, delay) => {
    if (!el) return;

    el.style.setProperty("--vn-delay", `${delay}ms`);
    el.classList.add("vn-reveal");

    if (reducedMotionRef.current) {
      el.classList.add("vn-reveal-visible");
      return;
    }

    if (observerRef.current) {
      observerRef.current.observe(el);
    } else {
      pendingRef.current.push(el);
    }
  }, []);

  return (
    <ScrollRevealContext.Provider value={register}>
      {children}
    </ScrollRevealContext.Provider>
  );
}

type RevealDelay = number;

function VintageReveal({
  children,
  className,
  delay = 0,
  as: Component = "div",
}: {
  children: ReactNode;
  className?: string;
  delay?: RevealDelay;
  as?: ElementType;
}) {
  const register = useContext(ScrollRevealContext);

  const ref = useCallback(
    (el: HTMLElement | null) => {
      register?.(el, delay);
    },
    [register, delay],
  );

  return (
    <Component ref={ref} className={className}>
      {children}
    </Component>
  );
}

function ScissorsIcon({ size = 24 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <circle cx="6" cy="6" r="3" />
      <circle cx="6" cy="18" r="3" />
      <path d="M8.5 8.5L20 20" />
      <path d="M8.5 15.5L20 4" />
    </svg>
  );
}

function EstablishmentBadge({
  nome,
  subtitle,
  size = 120,
  idSuffix = "",
  color = "var(--accent-vintage)",
}: {
  nome: string;
  subtitle: string;
  size?: number;
  idSuffix?: string;
  color?: string;
}) {
  const topArcId = `badge-top-${idSuffix}`;
  const bottomArcId = `badge-bottom-${idSuffix}`;
  const nameText = nome.length > 20 ? `${nome.slice(0, 20).trimEnd()}…` : nome;
  const subText =
    subtitle.length > 18
      ? `${subtitle.slice(0, 18).trimEnd()}…`
      : subtitle;
  const iconSize = Math.round(size * 0.2);

  return (
    <svg
      viewBox="0 0 120 120"
      width={size}
      height={size}
      style={{ color, display: "block" }}
      aria-hidden
    >
      <circle
        cx="60"
        cy="60"
        r="55"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <circle
        cx="60"
        cy="60"
        r="47"
        fill="none"
        stroke="currentColor"
        strokeWidth="0.5"
      />
      <defs>
        <path id={topArcId} d="M 22 62 A 38 38 0 0 1 98 62" fill="none" />
        <path id={bottomArcId} d="M 98 58 A 38 38 0 0 1 22 58" fill="none" />
      </defs>
      <text
        fontSize="7"
        fill="currentColor"
        letterSpacing="0.15em"
        className={courierPrime.className}
      >
        <textPath href={`#${topArcId}`} startOffset="50%" textAnchor="middle">
          {nameText.toUpperCase()}
        </textPath>
      </text>
      <circle cx="42" cy="38" r="1" fill="currentColor" opacity="0.6" />
      <circle cx="60" cy="34" r="1" fill="currentColor" opacity="0.6" />
      <circle cx="78" cy="38" r="1" fill="currentColor" opacity="0.6" />
      <g transform="translate(60, 60)">
        <g transform={`translate(${-iconSize / 2}, ${-iconSize / 2})`}>
          <ScissorsIcon size={iconSize} />
        </g>
      </g>
      <circle cx="42" cy="82" r="1" fill="currentColor" opacity="0.6" />
      <circle cx="60" cy="86" r="1" fill="currentColor" opacity="0.6" />
      <circle cx="78" cy="82" r="1" fill="currentColor" opacity="0.6" />
      <text
        fontSize="6.5"
        fill="currentColor"
        letterSpacing="0.12em"
        className={courierPrime.className}
      >
        <textPath
          href={`#${bottomArcId}`}
          startOffset="50%"
          textAnchor="middle"
        >
          {subText.toUpperCase()}
        </textPath>
      </text>
    </svg>
  );
}

function ColumnRuleDivider() {
  return (
    <div className="vn-column-divider" aria-hidden>
      <div className="vn-column-divider-thick" />
      <div className="vn-column-divider-thin" />
    </div>
  );
}

function SectionHeader({ title }: { title: string }) {
  return (
    <header className="vn-section-header">
      <div className="vn-section-header-rule" />
      <h2 className={`${dmSerifDisplay.className} vn-section-header-title`}>
        {title}
      </h2>
      <div className="vn-section-header-rule" />
    </header>
  );
}

function TickerStrip({ content }: { content: string }) {
  const loop = content.repeat(4);

  return (
    <div className="vn-ticker" aria-hidden>
      <div className="vn-ticker-track">
        <span className={`${courierPrime.className} vn-ticker-text`}>
          {loop}
        </span>
        <span className={`${courierPrime.className} vn-ticker-text`}>
          {loop}
        </span>
      </div>
    </div>
  );
}

function NewspaperMasthead({
  nome,
  loginPath,
  tagline,
}: {
  nome: string;
  loginPath: string;
  tagline: string;
}) {
  const today = new Date();

  return (
    <header className="vn-masthead">
      <Link href={loginPath} className={`${courierPrime.className} vn-masthead-login`}>
        Entrar
      </Link>

      <div className="vn-masthead-row1">
        <p className={`${courierPrime.className} vn-masthead-date`}>
          {formatMastheadDate(today)}
        </p>
        <h1 className={`${abrilFatface.className} vn-masthead-name`}>{nome}</h1>
        <p className={`${courierPrime.className} vn-masthead-edition`}>
          EDIÇÃO Nº 001
        </p>
      </div>

      <div className="vn-masthead-rule-thin" />

      <p className={`${courierPrime.className} vn-masthead-tagline`}>
        {tagline}
      </p>

      <div className="vn-masthead-rule-group">
        <div className="vn-masthead-rule-thick" />
        <div className="vn-masthead-rule-thin-spaced" />
      </div>
    </header>
  );
}

function FrontPage({
  nome,
  sobre,
  heroPhotos,
  efeitoTransicao,
  tempoTransicaoSegundos,
  efeitoFotoViva,
  efeitoFotoVivaAtivo,
  city,
  eyebrow,
  ctaAgendar,
  motto,
  captionSuffix,
  subtitleFallback,
}: {
  nome: string;
  sobre: string;
  heroPhotos: string[];
  efeitoTransicao: string;
  tempoTransicaoSegundos: number;
  efeitoFotoViva: string;
  efeitoFotoVivaAtivo: boolean;
  city: string;
  eyebrow: string;
  ctaAgendar: string;
  motto: string;
  captionSuffix: string;
  subtitleFallback: string;
}) {
  const captionCity = city || "Brooklyn";

  return (
    <section className="vn-front-page">
      <div className="vn-front-grid">
        <div className="vn-front-photo-col">
          <div className="vn-front-photo-wrap">
            <HeroSlideshow
              fotos={heroPhotos}
              efeitoTransicao={efeitoTransicao}
              tempoTransicaoSegundos={tempoTransicaoSegundos}
              efeitoFotoViva={efeitoFotoViva}
              efeitoFotoVivaAtivo={efeitoFotoVivaAtivo}
              alt={`Foto de capa ${nome}`}
              className="vn-front-slideshow"
            />
          </div>
          <p className={`${courierPrime.className} vn-front-caption`}>
            {captionCity}, {eyebrow} {captionSuffix}
          </p>
        </div>

        <div className="vn-front-rule" aria-hidden />

        <div className="vn-front-main">
          <h2 className={`${abrilFatface.className} vn-front-headline`}>
            {nome.split(/\s+/).map((word) => (
              <span key={word} className="vn-front-headline-word">
                {word}
              </span>
            ))}
          </h2>

          <div className="vn-front-rule-2" />

          <p className={`${dmSerifDisplay.className} vn-front-subheadline`}>
            {getSubheadline(sobre, subtitleFallback)}
          </p>

          <div className="vn-front-decor-rule-group" aria-hidden>
            <div className="vn-front-decor-rule-thick" />
            <div className="vn-front-decor-rule-thin" />
          </div>

          <p className={`${courierPrime.className} vn-front-motto`}>
            {motto}
          </p>

          <div className="vn-front-cta-row">
            <a href="#servicos" className={`${courierPrime.className} vn-front-cta`}>
              Ver serviços
            </a>
            <p className={`${lora.className} vn-front-cta-sub`}>
              {ctaAgendar}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function FeatureArticle({
  profissional,
}: {
  profissional: TenantPublicPageProps["profissionais"][number];
}) {
  const initial = profissional.nome.charAt(0).toUpperCase();

  return (
    <ProfissionalHotspot profissional={profissional}>
      <article className="vn-feature-article">
        <div className="vn-feature-photo-col">
          {profissional.foto ? (
            <Image
              src={profissional.foto}
              alt={profissional.nome}
              width={200}
              height={260}
              className="vn-feature-photo"
            />
          ) : (
            <div className={`${abrilFatface.className} vn-feature-photo-placeholder`}>
              {initial}
            </div>
          )}
        </div>

        <div className="vn-feature-text-col">
          <h3 className={`${abrilFatface.className} vn-feature-headline`}>
            {profissional.nome}
          </h3>

          <div className="vn-feature-rule" />

          <p className={`${courierPrime.className} vn-feature-byline`}>
            Por nossa equipe • {profissional.especialidade}
          </p>

          <p className={`${lora.className} vn-feature-body`}>
            Especialista em {profissional.especialidade}, {profissional.nome} traz
            precisão e dedicação a cada atendimento. Com técnica apurada e atenção
            aos detalhes, garante resultados que fidelizam clientes há anos.
          </p>

          <p className={`${courierPrime.className} vn-feature-specialty`}>
            {profissional.especialidade}
          </p>
        </div>
      </article>
    </ProfissionalHotspot>
  );
}

function CornerStamp() {
  return (
    <div className="vn-corner-stamp" aria-hidden>
      <svg width="28" height="28" viewBox="0 0 28 28">
        <circle
          cx="14"
          cy="14"
          r="12"
          fill="none"
          stroke="var(--accent-vintage)"
          strokeWidth="1"
          strokeDasharray="3 2"
          opacity="0.4"
        />
        <g
          transform="translate(14, 14)"
          style={{ color: "var(--accent-vintage)", opacity: 0.4 }}
        >
          <g transform="translate(-5, -5)">
            <ScissorsIcon size={10} />
          </g>
        </g>
      </svg>
    </div>
  );
}

function ServicoCardIcon({
  iconeSlug,
  nome,
}: {
  iconeSlug: string | null;
  nome: string;
}) {
  const icon = getServicoIcon(iconeSlug);

  if (icon) {
    return (
      <span className="vn-classified-icon-svg" aria-hidden>
        {icon.svg}
      </span>
    );
  }

  return (
    <span className={`${abrilFatface.className} vn-classified-letter`} aria-hidden>
      {nome.charAt(0).toUpperCase()}
    </span>
  );
}

function ClassifiedAd({
  servico,
  delay = 0,
}: {
  servico: TenantPublicPageProps["servicos"][number];
  delay?: number;
}) {
  const register = useContext(ScrollRevealContext);
  const priceText = formatarMoeda(servico.preco).replace(/^R\$\s?/, "");
  const hasImage = Boolean(servico.imagemUrl);

  const ref = useCallback(
    (el: HTMLElement | null) => {
      register?.(el, delay);
    },
    [register, delay],
  );

  return (
    <ServicoExpandivel
      servico={servico}
      trigger={({ open, toggle }) => (
        <button
          ref={ref}
          type="button"
          onClick={toggle}
          aria-expanded={open}
          className="vn-classified-ad"
          style={{
            width: "100%",
            textAlign: "left",
            cursor: "pointer",
            font: "inherit",
            color: "inherit",
          }}
        >
          <CornerStamp />

          <header className="vn-classified-header">
            {hasImage ? (
              <Image
                src={servico.imagemUrl!}
                alt={servico.nome}
                width={40}
                height={40}
                className="vn-classified-thumb"
              />
            ) : servico.iconeSlug ? (
              <div className="vn-classified-icon-wrap">
                <ServicoCardIcon iconeSlug={servico.iconeSlug} nome={servico.nome} />
              </div>
            ) : (
              <div className={`${abrilFatface.className} vn-classified-letter-wrap`}>
                {servico.nome.charAt(0).toUpperCase()}
              </div>
            )}
            <h3 className={`${dmSerifDisplay.className} vn-classified-name`}>
              {servico.nome}
            </h3>
          </header>

          {servico.descricao ? (
            <p className={`${lora.className} vn-classified-desc`}>
              {servico.descricao}
            </p>
          ) : null}

          <footer className="vn-classified-footer">
            <span className={`${courierPrime.className} vn-classified-duration`}>
              {formatarDuracao(servico.duracaoMinutos)}
            </span>
            <div className="vn-classified-price-wrap">
              <span className={`${courierPrime.className} vn-classified-currency`}>
                R$
              </span>
              <span className={`${abrilFatface.className} vn-classified-price`}>
                {priceText}
              </span>
            </div>
          </footer>
        </button>
      )}
    />
  );
}

function StarRating({ nota }: { nota: number }) {
  return (
    <span className="vn-letter-stars" aria-label={`${nota} de 5`}>
      {Array.from({ length: 5 }, (_, index) => (
        <span
          key={index}
          className={index < nota ? undefined : "vn-letter-star-empty"}
          aria-hidden
        >
          ★
        </span>
      ))}
    </span>
  );
}

function Postmark({ date }: { date: Date }) {
  return (
    <div className={`${courierPrime.className} vn-postmark`} aria-hidden>
      <svg width="56" height="56" viewBox="0 0 56 56">
        <circle
          cx="28"
          cy="28"
          r="26"
          fill="none"
          stroke="var(--accent-vintage)"
          strokeWidth="0.8"
          strokeDasharray="4 3"
          opacity="0.5"
        />
      </svg>
      <span className="vn-postmark-text">{formatPostmarkDate(date)}</span>
    </div>
  );
}

function LetterToEditor({
  avaliacao,
}: {
  avaliacao: TenantPublicPageProps["avaliacoes"][number];
}) {
  const text = avaliacao.comentario || "";
  if (text.length === 0) {
    return null;
  }

  const first = text[0];
  const rest = text.substring(1);

  return (
    <article className="vn-letter">
      <Postmark date={avaliacao.criadaEm} />

      <header className="vn-letter-header">
        <div>
          <p className={`${lora.className} vn-letter-salutation`}>Ao Editor,</p>
          <p className={`${dmSerifDisplay.className} vn-letter-author`}>
            {avaliacao.autorNome}
          </p>
          <StarRating nota={avaliacao.nota} />
        </div>
        <p className={`${courierPrime.className} vn-letter-date`}>
          {formatLetterDate(avaliacao.criadaEm)}
        </p>
      </header>

      <div className="vn-letter-rule" />

      <p className={`${lora.className} vn-letter-body`}>
        <span className={`${abrilFatface.className} dropcap`}>{first}</span>
        {rest}
      </p>
      <div style={{ clear: "both" }} />

      {avaliacao.resposta ? (
        <footer className="vn-letter-footer">
          <span className={`${courierPrime.className} vn-letter-editor-note`}>
            Nota da redação:
          </span>
          <p className={`${lora.className} vn-letter-resposta`}>
            {avaliacao.resposta}
          </p>
        </footer>
      ) : null}
    </article>
  );
}

function VintageMapa({
  latitude,
  longitude,
}: {
  latitude: number;
  longitude: number;
}) {
  return (
    <div className="vn-map-wrap">
      <LeafletMapLazy
        latitude={latitude}
        longitude={longitude}
        readOnly
        className="h-full w-full border-0"
      />
    </div>
  );
}

function IPhoneMockup({ nome }: { nome: string }) {
  const initial = nome.charAt(0).toUpperCase();

  return (
    <div className="vn-iphone" aria-hidden>
      <div className="vn-iphone-screen">
        <div className={`${courierPrime.className} vn-iphone-app-icon`}>
          {initial}
        </div>
        <p className={`${lora.className} vn-iphone-app-name`}>{nome}</p>
      </div>
    </div>
  );
}

const VINTAGE_STYLES = `
  .vn-page {
    min-height: 100%;
    max-width: 1200px;
    margin: 0 auto;
    background: var(--paper);
    color: var(--ink);
  }

  .vn-reveal {
    opacity: 1;
    transform: none;
  }

  .vn-reveal-visible {
    opacity: 1;
    transform: none;
  }

  /* Masthead */
  .vn-masthead {
    position: relative;
    padding: 54px clamp(16px, 4vw, 48px) 24px;
    background: var(--paper);
    border-bottom: 3px solid var(--ink);
  }

  .vn-masthead-login {
    position: absolute;
    top: 24px;
    right: clamp(16px, 4vw, 48px);
    font-size: 11px;
    font-weight: 400;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--ink);
    text-decoration: none;
    border-bottom: 1px solid var(--ink);
    z-index: 2;
  }

  .vn-app-agendar {
    display: inline-block;
    margin-top: 16px;
    font-size: 11px;
    font-weight: 400;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--ink);
    text-decoration: none;
    border-bottom: 1px solid var(--ink);
  }

  .vn-masthead-row1 {
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: end;
    gap: 16px;
  }

  .vn-masthead-date {
    margin: 0;
    font-size: 10px;
    font-weight: 400;
    letter-spacing: 0.15em;
    text-transform: uppercase;
    color: var(--ink-muted);
  }

  .vn-masthead-name {
    margin: 0;
    font-size: clamp(2.4rem, 6vw, 5rem);
    font-weight: 400;
    line-height: 1;
    letter-spacing: -0.02em;
    text-align: center;
    color: var(--ink);
  }

  .vn-masthead-edition {
    margin: 0;
    font-size: 10px;
    font-weight: 400;
    letter-spacing: 0.15em;
    text-transform: uppercase;
    color: var(--ink-muted);
    text-align: right;
  }

  .vn-masthead-rule-thin {
    height: 1px;
    background: var(--ink);
    margin: 8px 0;
  }

  .vn-masthead-tagline {
    margin: 0;
    font-size: 9px;
    font-weight: 400;
    letter-spacing: 0.2em;
    text-transform: uppercase;
    color: var(--ink-muted);
    text-align: center;
  }

  .vn-masthead-rule-group {
    display: flex;
    flex-direction: column;
    gap: 3px;
    margin-top: 8px;
  }

  .vn-masthead-rule-thick {
    height: 3px;
    background: var(--ink);
  }

  .vn-masthead-rule-thin-spaced {
    height: 1px;
    background: var(--ink);
  }

  /* Ticker */
  .vn-ticker {
    width: 100%;
    height: 32px;
    overflow: hidden;
    background: var(--accent-vintage);
  }

  .vn-ticker-track {
    display: flex;
    width: max-content;
    animation: vn-ticker 20s linear infinite;
  }

  .vn-ticker-text {
    flex-shrink: 0;
    font-size: 11px;
    font-weight: 400;
    letter-spacing: 0.15em;
    text-transform: uppercase;
    line-height: 32px;
    white-space: nowrap;
    color: var(--paper);
  }

  @keyframes vn-ticker {
    from { transform: translateX(0); }
    to { transform: translateX(-50%); }
  }

  /* Front page */
  .vn-front-page {
    padding: 32px clamp(16px, 4vw, 48px);
    border-bottom: 2px solid var(--ink);
    background: var(--paper);
  }

  .vn-front-grid {
    display: grid;
    grid-template-columns: 1fr;
    gap: 24px;
  }

  .vn-front-photo-col {
    order: -1;
  }

  .vn-front-photo-wrap {
    position: relative;
    width: 100%;
    height: 50vw;
    max-height: 480px;
    overflow: hidden;
    border: 1px solid var(--border-paper);
  }

  .vn-front-slideshow {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
  }

  .vn-front-slideshow [class*="layer"] > [class*="photo"],
  .vn-front-slideshow [class*="mosaicCell"] {
    filter: sepia(30%) contrast(1.1) brightness(0.9);
  }

  .vn-front-caption {
    margin: 8px 0 0;
    padding-top: 8px;
    border-top: 1px solid var(--border-paper);
    font-size: 11px;
    font-style: italic;
    font-weight: 400;
    color: var(--ink-muted);
  }

  .vn-front-rule {
    display: none;
  }

  .vn-front-headline {
    margin: 0;
    font-size: clamp(2.2rem, 7vw, 6rem);
    font-weight: 400;
    line-height: 0.88;
    letter-spacing: -0.03em;
    color: var(--ink);
  }

  .vn-front-headline-word {
    display: block;
  }

  .vn-front-rule-2 {
    height: 2px;
    background: var(--ink);
    margin: 16px 0;
  }

  .vn-front-subheadline {
    margin: 0;
    font-size: 20px;
    font-weight: 400;
    color: var(--ink);
  }

  .vn-front-rule-1 {
    height: 1px;
    background: var(--ink);
    margin: 12px 0;
  }

  .vn-front-decor-rule-group {
    display: flex;
    flex-direction: column;
    gap: 3px;
    margin-top: 12px;
  }

  .vn-front-decor-rule-thick {
    height: 3px;
    background: var(--ink);
  }

  .vn-front-decor-rule-thin {
    height: 1px;
    background: var(--ink);
  }

  .vn-front-motto {
    margin: 12px 0 0;
    font-size: 10px;
    font-weight: 400;
    letter-spacing: 0.15em;
    text-transform: uppercase;
    color: var(--ink-muted);
  }

  .vn-front-cta-row {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
    margin-top: 16px;
  }

  .vn-front-cta {
    display: inline-block;
    padding: 10px 28px;
    border: 2px solid var(--ink);
    border-radius: 0;
    font-size: 11px;
    font-weight: 400;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--ink);
    background: transparent;
    text-decoration: none;
    transition: background 200ms ease, color 200ms ease;
  }

  .vn-front-cta:hover {
    background: var(--ink);
    color: var(--paper);
  }

  .vn-front-cta-sub {
    margin: 0;
    font-size: 13px;
    font-style: italic;
    font-weight: 400;
    color: var(--ink-muted);
  }

  @media (min-width: 768px) {
    .vn-front-grid {
      grid-template-columns: 1fr 1px 380px;
      gap: 0 32px;
      align-items: start;
    }

    .vn-front-photo-col {
      order: 0;
      grid-column: 3;
      grid-row: 1;
    }

    .vn-front-rule {
      display: block;
      width: 1px;
      background: var(--ink);
      align-self: stretch;
      grid-column: 2;
      grid-row: 1;
    }

    .vn-front-main {
      grid-column: 1;
      grid-row: 1;
    }

    .vn-front-photo-wrap {
      height: auto;
      aspect-ratio: 4 / 5;
      max-height: none;
    }

    .vn-front-cta-row {
      flex-direction: row;
      align-items: center;
      gap: 24px;
    }
  }

  /* Column divider */
  .vn-column-divider {
    display: flex;
    flex-direction: column;
    gap: 3px;
    background: var(--paper);
  }

  .vn-column-divider-thick {
    height: 3px;
    background: var(--ink);
  }

  .vn-column-divider-thin {
    height: 1px;
    background: var(--ink);
  }

  /* Section header */
  .vn-section {
    padding: 32px clamp(16px, 4vw, 48px);
    background: var(--paper);
  }

  .vn-section-header {
    display: flex;
    align-items: center;
    gap: 16px;
    border-top: 3px solid var(--ink);
    border-bottom: 1px solid var(--ink);
    padding: 6px 0;
    margin-bottom: 24px;
  }

  .vn-section-header-rule {
    flex: 1;
    height: 1px;
    background: var(--ink);
  }

  .vn-section-header-title {
    margin: 0;
    font-size: 13px;
    font-weight: 400;
    letter-spacing: 0.2em;
    text-transform: uppercase;
    color: var(--ink);
    white-space: nowrap;
  }

  .vn-empty-text {
    margin: 0;
    font-size: 15px;
    font-weight: 400;
    line-height: 1.7;
    color: var(--ink-muted);
    text-align: center;
  }

  /* Feature articles */
  .vn-feature-article {
    display: grid;
    grid-template-columns: 1fr;
    gap: 16px;
    padding: 24px 0;
    border-bottom: 1px solid var(--border-paper);
  }

  .vn-feature-article:last-child {
    border-bottom: none;
  }

  .vn-feature-photo,
  .vn-feature-photo-placeholder {
    width: 100%;
    height: 200px;
    object-fit: cover;
    object-position: top;
    border: 1px solid var(--border-paper);
  }

  .vn-feature-photo {
    filter: sepia(40%) contrast(1.05);
  }

  .vn-feature-photo-placeholder {
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--paper-dark);
    font-size: 52px;
    color: var(--ink-muted);
  }

  .vn-feature-headline {
    margin: 0 0 8px;
    font-size: 28px;
    font-weight: 400;
    line-height: 1;
    color: var(--ink);
  }

  .vn-feature-rule {
    height: 1px;
    background: var(--ink);
    margin: 8px 0;
  }

  .vn-feature-byline {
    margin: 0 0 12px;
    font-size: 10px;
    font-weight: 400;
    letter-spacing: 0.15em;
    text-transform: uppercase;
    color: var(--accent-vintage);
  }

  .vn-feature-body {
    margin: 0;
    font-size: 14px;
    font-weight: 400;
    line-height: 1.7;
    color: var(--ink);
  }

  .vn-feature-specialty {
    margin: 16px 0 0;
    padding-top: 8px;
    border-top: 1px solid var(--border-paper);
    font-size: 10px;
    font-weight: 400;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--accent-vintage);
  }

  @media (min-width: 768px) {
    .vn-feature-article {
      grid-template-columns: 200px 1fr;
      gap: 24px;
    }

    .vn-feature-photo,
    .vn-feature-photo-placeholder {
      width: 200px;
      height: 260px;
    }
  }

  /* Classified ads */
  .vn-classified-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
    gap: 0;
  }

  .vn-classified-ad {
    position: relative;
    display: flex;
    flex-direction: column;
    min-height: 140px;
    padding: 20px;
    border: 1px solid var(--ink);
    margin: -1px 0 0 -1px;
  }

  .vn-classified-header {
    display: flex;
    align-items: center;
    gap: 12px;
    padding-bottom: 8px;
    margin-bottom: 12px;
    border-bottom: 2px solid var(--ink);
  }

  .vn-classified-thumb {
    width: 40px;
    height: 40px;
    object-fit: cover;
    border: 1px solid var(--ink);
    flex-shrink: 0;
  }

  .vn-classified-icon-wrap,
  .vn-classified-letter-wrap {
    display: flex;
    width: 40px;
    height: 40px;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    border: 1px solid var(--ink);
  }

  .vn-classified-letter-wrap {
    border-width: 2px;
    font-size: 22px;
    color: var(--ink);
  }

  .vn-classified-icon-svg {
    display: flex;
    width: 20px;
    height: 20px;
    color: var(--ink);
  }

  .vn-classified-icon-svg svg {
    width: 20px;
    height: 20px;
  }

  .vn-classified-letter {
    font-size: 22px;
    line-height: 1;
    color: var(--ink);
  }

  .vn-classified-name {
    margin: 0;
    font-size: 20px;
    font-weight: 400;
    color: var(--ink);
  }

  .vn-classified-desc {
    margin: 0 0 12px;
    flex: 1;
    font-size: 13px;
    font-weight: 400;
    line-height: 1.5;
    color: var(--ink-muted);
  }

  .vn-classified-footer {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    padding-top: 8px;
    margin-top: auto;
    border-top: 1px solid var(--border-paper);
  }

  .vn-classified-duration {
    font-size: 11px;
    font-weight: 400;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--ink-muted);
  }

  .vn-classified-price-wrap {
    text-align: right;
  }

  .vn-classified-currency {
    font-size: 11px;
    font-weight: 400;
    color: var(--accent-vintage);
    vertical-align: super;
    margin-right: 2px;
  }

  .vn-classified-price {
    font-size: 36px;
    font-weight: 400;
    color: var(--accent-vintage);
    line-height: 1;
  }

  .vn-corner-stamp {
    position: absolute;
    top: 8px;
    right: 8px;
    pointer-events: none;
  }

  /* Letters to the editor */
  .vn-letters-intro {
    margin: 0 0 24px;
    font-size: 13px;
    font-style: italic;
    font-weight: 400;
    color: var(--ink-muted);
  }

  .vn-letter {
    position: relative;
    overflow: visible;
    padding: 28px;
    margin-bottom: 24px;
    border: 1px solid var(--border-paper);
    background: #FDFAF0;
  }

  .vn-letter:last-child {
    margin-bottom: 0;
  }

  .vn-letter-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 16px;
  }

  .vn-letter-salutation {
    margin: 0 0 4px;
    font-size: 13px;
    font-style: italic;
    font-weight: 400;
    color: var(--ink-muted);
  }

  .vn-letter-author {
    margin: 0 0 4px;
    font-size: 20px;
    font-weight: 400;
    color: var(--ink);
  }

  .vn-letter-stars {
    font-size: 13px;
    color: var(--accent-vintage);
    line-height: 1;
  }

  .vn-letter-star-empty {
    opacity: 0.2;
  }

  .vn-letter-date {
    margin: 0;
    font-size: 11px;
    font-weight: 400;
    color: var(--ink-muted);
    text-align: right;
    flex-shrink: 0;
  }

  .vn-letter-rule {
    height: 1px;
    background: var(--border-paper);
    margin: 16px 0;
  }

  .vn-letter-body {
    margin: 0;
    font-size: 15px;
    font-weight: 400;
    line-height: 1.8;
    color: var(--ink);
  }

  .dropcap {
    float: left;
    font-size: 54px;
    font-weight: 400;
    line-height: 0.78;
    margin-top: 4px;
    margin-right: 6px;
    color: var(--accent-vintage);
  }

  .vn-letter-footer {
    margin-top: 20px;
    padding-top: 16px;
    border-top: 1px solid var(--border-paper);
  }

  .vn-letter-editor-note {
    display: block;
    margin-bottom: 6px;
    font-size: 10px;
    font-weight: 400;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--accent-vintage);
  }

  .vn-letter-resposta {
    margin: 0;
    font-size: 14px;
    font-style: italic;
    font-weight: 400;
    color: var(--ink-muted);
  }

  .vn-postmark {
    position: absolute;
    top: 12px;
    right: 12px;
    width: 56px;
    height: 56px;
    transform: rotate(-12deg);
    pointer-events: none;
  }

  .vn-postmark-text {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 9px;
    font-weight: 400;
    text-align: center;
    color: var(--accent-vintage);
    opacity: 0.5;
    line-height: 1.1;
  }

  /* Localização */
  .vn-local-grid {
    display: grid;
    grid-template-columns: 1fr;
    gap: 24px;
  }

  .vn-local-rule {
    display: none;
  }

  .vn-map-wrap {
    height: 280px;
    overflow: hidden;
    border: 1px solid var(--border-paper);
    filter: sepia(40%) contrast(0.9) brightness(1.1) saturate(0.6);
  }

  .vn-local-info-header {
    margin: 0 0 12px;
    padding-bottom: 4px;
    border-bottom: 1px solid var(--ink);
    font-size: 9px;
    font-weight: 400;
    letter-spacing: 0.2em;
    text-transform: uppercase;
    color: var(--accent-vintage);
  }

  .vn-info-item {
    padding: 12px 0;
    border-bottom: 1px solid var(--border-paper);
  }

  .vn-info-item:last-of-type {
    border-bottom: none;
  }

  .vn-info-label {
    display: block;
    margin-bottom: 4px;
    font-size: 9px;
    font-weight: 400;
    letter-spacing: 0.15em;
    text-transform: uppercase;
    color: var(--accent-vintage);
  }

  .vn-info-value {
    margin: 0;
    font-size: 14px;
    font-weight: 400;
    line-height: 1.6;
    color: var(--ink);
  }

  .vn-como-chegar-btn {
    display: inline-flex;
    margin-top: 16px;
    padding: 10px 20px;
    border: 2px solid var(--ink);
    border-radius: 0;
    font-size: 10px;
    font-weight: 400;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--ink);
    background: transparent;
    text-decoration: none;
    transition: background 200ms ease, color 200ms ease;
  }

  .vn-como-chegar-btn:hover {
    background: var(--ink);
    color: var(--paper);
  }

  .vn-contact-card {
    min-width: 180px;
    padding: 16px;
    border: 2px solid var(--ink);
    text-align: center;
    font-size: 11px;
  }

  .vn-contact-card-name {
    margin: 8px 0;
    font-size: 15px;
    font-weight: 400;
    color: var(--ink);
  }

  .vn-contact-card-rule {
    height: 1px;
    background: var(--ink);
    margin: 8px 0;
  }

  .vn-contact-card-tagline {
    margin: 0;
    font-size: 11px;
    font-style: italic;
    font-weight: 400;
    color: var(--ink-muted);
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .vn-contact-card-phone {
    margin: 0;
    font-size: 12px;
    font-weight: 400;
    color: var(--accent-vintage);
  }

  @media (min-width: 768px) {
    .vn-local-grid {
      grid-template-columns: 1fr 1px 1fr 1px minmax(180px, 200px);
      gap: 24px;
      align-items: stretch;
    }

    .vn-local-rule {
      display: block;
      width: 1px;
      background: var(--border-paper);
      align-self: stretch;
    }
  }

  /* App section */
  .vn-app-section {
    background: var(--bg-vintage);
    padding: 48px clamp(16px, 4vw, 48px);
    border-top: 3px solid var(--accent-vintage);
    border-bottom: 3px solid var(--accent-vintage);
  }

  .vn-app-label {
    margin: 0 0 8px;
    font-size: 10px;
    font-weight: 400;
    letter-spacing: 0.2em;
    text-transform: uppercase;
    color: var(--accent-vintage);
    text-align: center;
  }

  .vn-app-headline {
    margin: 0;
    font-size: clamp(2.4rem, 6vw, 5rem);
    font-weight: 400;
    line-height: 1;
    color: var(--warm-white);
    text-align: center;
  }

  .vn-app-sub {
    margin: 8px 0 0;
    font-size: 20px;
    font-weight: 400;
    color: var(--accent-vintage);
    text-align: center;
  }

  .vn-app-grid {
    display: grid;
    grid-template-columns: 1fr;
    gap: 48px;
    align-items: center;
    margin-top: 32px;
  }

  .vn-app-body {
    margin: 16px 0 0;
    font-size: 15px;
    font-weight: 400;
    line-height: 1.7;
    color: var(--warm-white-muted);
  }

  .vn-qr-placeholder {
    display: flex;
    width: 100px;
    height: 100px;
    margin-top: 24px;
    align-items: center;
    justify-content: center;
    border: 2px dashed var(--accent-vintage);
    border-radius: 0;
    font-size: 10px;
    font-weight: 400;
    color: var(--accent-vintage);
    opacity: 0.7;
    text-align: center;
    line-height: 1.3;
  }

  .vn-app-phone-col {
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .vn-app-footer {
    margin-top: 32px;
    padding-top: 16px;
    border-top: 1px solid var(--border-vintage);
    font-size: 10px;
    font-weight: 400;
    letter-spacing: 0.15em;
    text-transform: uppercase;
    color: var(--accent-vintage);
    text-align: center;
  }

  .vn-iphone {
    position: relative;
    width: 100%;
    max-width: 180px;
    height: auto;
    aspect-ratio: 1 / 2;
    margin: 0 auto;
    flex-shrink: 0;
    overflow: hidden;
    border: 1.5px solid rgba(255, 255, 255, 0.12);
    border-radius: 44px;
    background: linear-gradient(145deg, #2a2a2a, #1a1a1a);
    box-shadow:
      0 0 0 6px #1a1a1a,
      0 0 0 7px rgba(255, 255, 255, 0.08),
      0 32px 80px rgba(0, 0, 0, 0.5),
      0 8px 20px rgba(0, 0, 0, 0.3),
      inset 0 1px 0 rgba(255, 255, 255, 0.1);
  }

  .vn-iphone-screen {
    display: flex;
    height: 100%;
    flex-direction: column;
    padding-top: 50px;
    background: var(--bg-vintage);
  }

  .vn-iphone-app-icon {
    display: flex;
    width: 68px;
    height: 68px;
    margin: 28px auto 10px;
    align-items: center;
    justify-content: center;
    border-radius: 16px;
    background: var(--accent-vintage);
    font-size: 26px;
    font-weight: 800;
    color: var(--bg-vintage);
  }

  .vn-iphone-app-name {
    margin: 6px 0 0;
    text-align: center;
    font-size: 12px;
    color: var(--warm-white-muted);
  }

  @media (min-width: 768px) {
    .vn-app-grid {
      grid-template-columns: 1fr 1fr;
    }

    .vn-iphone {
      max-width: 220px;
      margin: 0;
    }
  }

  /* Footer colophon */
  .vn-footer {
    background: var(--paper);
    border-top: 3px solid var(--ink);
    padding: 32px clamp(16px, 4vw, 48px);
  }

  .vn-footer-grid {
    display: grid;
    grid-template-columns: 1fr;
    gap: 24px;
    text-align: center;
  }

  .vn-footer-left {
    margin: 0;
    font-size: 12px;
    font-weight: 400;
    line-height: 1.6;
    color: var(--ink-muted);
  }

  .vn-footer-center {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
  }

  .vn-footer-center-name {
    margin: 0;
    font-size: 14px;
    font-weight: 400;
    color: var(--ink);
  }

  .vn-footer-right {
    margin: 0;
    font-size: 10px;
    font-weight: 400;
    line-height: 1.6;
    color: var(--accent-vintage);
    text-align: center;
  }

  .vn-footer-right a {
    color: inherit;
    text-decoration: none;
  }

  .vn-footer-right a:hover {
    text-decoration: underline;
  }

  .vn-footer-bottom {
    margin-top: 24px;
    padding-top: 12px;
    border-top: 1px solid var(--border-paper);
    font-size: 8px;
    font-weight: 400;
    color: var(--ink-muted);
    text-align: center;
  }

  @media (min-width: 768px) {
    .vn-footer-grid {
      grid-template-columns: 1fr auto 1fr;
      align-items: center;
      text-align: left;
    }

    .vn-footer-center {
      justify-self: center;
    }

    .vn-footer-right {
      text-align: right;
      justify-self: end;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .vn-reveal {
      opacity: 1;
      transform: none;
      transition: none;
    }

    .vn-ticker-track {
      animation: none;
    }
  }
`;

export function TemaVintage({
  nome,
  sobre,
  fotoCapa,
  fotosHero,
  efeitoTransicao,
  tempoTransicaoSegundos,
  efeitoFotoViva,
  efeitoFotoVivaAtivo,
  endereco,
  latitude,
  longitude,
  enderecoFormatado,
  telefone,
  instagram,
  facebook,
  tiktok,
  youtube,
  siteUrl,
  horarioFuncionamento,
  loginPath,
  paletaSlug,
  profissionais,
  servicos,
  produtos,
  planos,
  avaliacoes,
  faqs = [],
  galeriaFotos = [],
  portfolioItens = [],
  mostrarProfissionais,
  mostrarServicos,
  mostrarAvaliacoes,
  mostrarEndereco,
  mostrarTelefone,
  mostrarRedesSociais,
  unidadeNicho,
  unidadeSubSegmento,
}: TenantPublicPageProps) {
  const v = vocabDe(unidadeNicho, unidadeSubSegmento);
  const textos = textosDoSegmento(unidadeNicho);
  const heroEyebrow = eyebrowPublico(
    unidadeNicho,
    unidadeSubSegmento,
    "Barbearia tradicional",
  );
  const themeVars = getThemeVars(paletaSlug);
  const heroPhotos = resolveHeroPhotos(fotosHero, fotoCapa);
  const city = resolveCity(endereco, enderecoFormatado);
  const enderecoExibicao = enderecoFormatado ?? endereco;
  const temMapa = latitude !== null && longitude !== null;
  const mapsUrl =
    mostrarEndereco &&
    temMapa &&
    latitude !== null &&
    longitude !== null
      ? `https://www.google.com/maps?q=${latitude},${longitude}`
      : null;
  const temEnderecoVisivel =
    mostrarEndereco && (temMapa || Boolean(enderecoExibicao));
  const temTelefoneVisivel = mostrarTelefone && Boolean(telefone);
  const temLocalizacao =
    temEnderecoVisivel || temTelefoneVisivel || Boolean(horarioFuncionamento);
  const redes = resolverRedesSociaisPublicas({
    instagram,
    facebook,
    tiktok,
    youtube,
    siteUrl,
  });
  const tagline =
    sobre.trim().split("\n")[0].trim() || textos.taglineFallback;

  return (
    <div className={`${lora.className} vn-page`} style={themeVars}>
      <style dangerouslySetInnerHTML={{ __html: VINTAGE_STYLES }} />
      <VintageScrollRevealProvider>
        <NewspaperMasthead
          nome={nome}
          loginPath={loginPath}
          tagline={textos.mastheadTagline}
        />
        <TickerStrip content={tickerDoSegmento(unidadeNicho)} />

        <VintageReveal>
          <FrontPage
            nome={nome}
            sobre={sobre}
            heroPhotos={heroPhotos}
            efeitoTransicao={efeitoTransicao}
            tempoTransicaoSegundos={tempoTransicaoSegundos}
            efeitoFotoViva={efeitoFotoViva}
            efeitoFotoVivaAtivo={efeitoFotoVivaAtivo}
            city={city}
            eyebrow={heroEyebrow}
            ctaAgendar={v.ctaAgendar}
            motto={textos.tagline}
            captionSuffix={textos.captionSuffix}
            subtitleFallback={textos.heroSubtitleWithName(nome)}
          />
        </VintageReveal>

        {mostrarProfissionais ? (
        <>
        <ColumnRuleDivider />

        <section className="vn-section">
          <VintageReveal>
            <SectionHeader title="Nossa Equipe" />
          </VintageReveal>
          {profissionais.length === 0 ? (
            <VintageReveal delay={80}>
              <p className="vn-empty-text">
                Nossa equipe será apresentada em breve.
              </p>
            </VintageReveal>
          ) : (
            profissionais.map((profissional, index) => (
              <VintageReveal key={profissional.id} delay={index * 80}>
                <FeatureArticle profissional={profissional} />
              </VintageReveal>
            ))
          )}
        </section>
        </>
        ) : null}

        {mostrarServicos ? (
        <>
        <ColumnRuleDivider />

        <section id="servicos" className="vn-section">
          <VintageReveal>
            <SectionHeader title="Serviços & Tarifas" />
          </VintageReveal>
          {servicos.length === 0 ? (
            <VintageReveal delay={80}>
              <p className="vn-empty-text">
                {v.servicos} serão divulgados em breve.
              </p>
            </VintageReveal>
          ) : (
            <div className="vn-classified-grid">
              {servicos.map((servico, index) => (
                <ClassifiedAd
                  key={servico.id}
                  servico={servico}
                  delay={index * 80}
                />
              ))}
            </div>
          )}
        </section>
        </>
        ) : null}

        {produtos.length > 0 ? (
          <>
            <ColumnRuleDivider />
            <section id="produtos" className="vn-section">
              <VintageReveal>
                <ProdutosSecao
                  produtos={produtos}
                  variante="vintage"
                  titleClassName={dmSerifDisplay.className}
                />
              </VintageReveal>
            </section>
          </>
        ) : null}

        {planos.length > 0 ? (
          <>
            <ColumnRuleDivider />
            <section id="planos" className="vn-section">
              <VintageReveal>
                <PlanosSecao
                  planos={planos}
                  telefone={telefone}
                  variante="vintage"
                  titleClassName={dmSerifDisplay.className}
                />
              </VintageReveal>
            </section>
          </>
        ) : null}

        <PortfolioTrabalhosSecao
          itens={portfolioItens}
          mostrarProfissional={profissionais.length > 1}
        />

        {mostrarAvaliacoes && avaliacoes.length > 0 ? (
          <>
            <ColumnRuleDivider />
            <section className="vn-section">
              <VintageReveal>
                <SectionHeader title="Cartas ao Editor" />
              </VintageReveal>
              <VintageReveal delay={80}>
                <p className={`${lora.className} vn-letters-intro`}>
                  A seguir, depoimentos de nossos clientes sobre sua experiência.
                </p>
              </VintageReveal>
              {avaliacoes.map((avaliacao, index) => (
                <VintageReveal
                  key={avaliacao.id}
                  delay={(index + 1) * 80}
                >
                  <LetterToEditor avaliacao={avaliacao} />
                </VintageReveal>
              ))}
            </section>
          </>
        ) : null}

        {mostrarRedesSociais && redes.length > 0 ? (
          <>
            <ColumnRuleDivider />
            <VintageReveal>
              <RedesSociaisVintage
                redes={redes}
                titleClassName={dmSerifDisplay.className}
                labelClassName={courierPrime.className}
              />
            </VintageReveal>
          </>
        ) : null}

        {temLocalizacao ? (
          <>
            <ColumnRuleDivider />
            <section className="vn-section">
              <VintageReveal>
                <SectionHeader title="Como nos Encontrar" />
              </VintageReveal>
              <div className="vn-local-grid">
                {temEnderecoVisivel && temMapa && latitude !== null && longitude !== null ? (
                  <VintageReveal delay={80}>
                    <VintageMapa latitude={latitude} longitude={longitude} />
                  </VintageReveal>
                ) : (
                  <div />
                )}

                <div className="vn-local-rule" aria-hidden />

                <VintageReveal delay={160}>
                  <div>
                    <p className={`${courierPrime.className} vn-local-info-header`}>
                      Expediente
                    </p>
                    {temEnderecoVisivel && enderecoExibicao ? (
                      <div className="vn-info-item">
                        <span className={`${courierPrime.className} vn-info-label`}>
                          Endereço
                        </span>
                        <p className={`${lora.className} vn-info-value`}>
                          {enderecoExibicao}
                        </p>
                      </div>
                    ) : null}
                    {temTelefoneVisivel ? (
                      <div className="vn-info-item">
                        <span className={`${courierPrime.className} vn-info-label`}>
                          Telefone
                        </span>
                        <p className={`${lora.className} vn-info-value`}>
                          {telefone}
                        </p>
                      </div>
                    ) : null}
                    {horarioFuncionamento ? (
                      <div className="vn-info-item">
                        <span className={`${courierPrime.className} vn-info-label`}>
                          Horário
                        </span>
                        <p className={`${lora.className} vn-info-value`}>
                          {horarioFuncionamento}
                        </p>
                      </div>
                    ) : null}
                    {mapsUrl ? (
                      <a
                        href={mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`${courierPrime.className} vn-como-chegar-btn`}
                      >
                        Como chegar
                      </a>
                    ) : null}
                  </div>
                </VintageReveal>

                <div className="vn-local-rule" aria-hidden />

                <VintageReveal delay={240}>
                  <div className="vn-contact-card">
                    <EstablishmentBadge
                      nome={nome}
                      subtitle={city || ""}
                      size={48}
                      idSuffix="contact"
                      color="var(--ink)"
                    />
                    <p className={`${abrilFatface.className} vn-contact-card-name`}>
                      {nome}
                    </p>
                    <div className="vn-contact-card-rule" />
                    <p className={`${lora.className} vn-contact-card-tagline`}>
                      {tagline}
                    </p>
                    <div className="vn-contact-card-rule" />
                    {temTelefoneVisivel ? (
                      <p className={`${courierPrime.className} vn-contact-card-phone`}>
                        {telefone}
                      </p>
                    ) : null}
                  </div>
                </VintageReveal>
              </div>
            </section>
          </>
        ) : null}

        <ColumnRuleDivider />

        <section className="vn-app-section">
          <VintageReveal>
            <p className={`${courierPrime.className} vn-app-label`}>
              Anúncio Especial
            </p>
            <h2 className={`${abrilFatface.className} vn-app-headline`}>
              {v.ctaAgendarCurto}.
            </h2>
            <p className={`${dmSerifDisplay.className} vn-app-sub`}>
              Sem baixar app. Sem criar conta.
            </p>
          </VintageReveal>

          <div className="vn-app-grid">
            <VintageReveal delay={80}>
              <div>
                <p className={`${lora.className} vn-app-body`}>
                  Escolha o serviço, o horário e confirme em poucos toques,
                  direto nesta página.
                </p>
                <AgendarCta
                  loginPath={loginPath}
                  className={`${courierPrime.className} vn-app-agendar`}
                >
                  Agendar horário
                </AgendarCta>
              </div>
            </VintageReveal>
            <VintageReveal delay={160} className="vn-app-phone-col">
              <IPhoneMockup nome={nome} />
            </VintageReveal>
          </div>

          <p className={`${courierPrime.className} vn-app-footer`}>
            Agendamento online na hora
          </p>
        </section>

        <StoreFaqGaleriaSections faqs={faqs} galeria={galeriaFotos} />

        <footer className="vn-footer">
          <div className="vn-footer-grid">
            <div className="vn-footer-left">
              <p>© 2026 {nome}</p>
              <p>Todos os direitos reservados</p>
            </div>
            <div className="vn-footer-center">
              <EstablishmentBadge
                nome={nome}
                subtitle={city || ""}
                size={40}
                idSuffix="footer"
                color="var(--ink)"
              />
              <p className={`${abrilFatface.className} vn-footer-center-name`}>
                {nome}
              </p>
            </div>
            <div className={`${courierPrime.className} vn-footer-right`}>
              <p>
                <Link href="https://seu-dominio.invalid">Powered by Vellum IA</Link>
              </p>
              <p>Sistema de gestão para {v.negocio}s</p>
            </div>
          </div>
          <p className={`${courierPrime.className} vn-footer-bottom`}>
            Este estabelecimento é gerenciado com orgulho pelo sistema Vellum IA
          </p>
        </footer>
      </VintageScrollRevealProvider>
    </div>
  );
}
