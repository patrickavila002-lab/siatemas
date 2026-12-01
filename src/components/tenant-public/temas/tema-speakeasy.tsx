"use client";

import { AgendarCta } from "@/components/store/agendar-cta";
import { ServicoExpandivel } from "@/components/store/servico-expandivel";
import {
  ProdutoHotspot,
  ProfissionalHotspot,
  StoreFaqGaleriaSections,
} from "@/components/store/store-hotspots";
import { SOCIAL_ICONS } from "@/components/tenant-public/social-icons";
import { ServicoIconInline } from "@/components/tenant-public/servico-icon-inline";
import type { TenantPublicPageProps } from "@/components/tenant-public/types";
import { PortfolioTrabalhosSecao } from "@/components/tenant-public/portfolio-secao";
import { formatarData, formatarDuracao, formatarMoeda } from "@/lib/format";
import { resolveHeroPhotos } from "@/lib/hero-effects";
import { resolverRedesSociaisPublicas } from "@/lib/redes-sociais";
import { buildWhatsAppLink } from "@/lib/whatsapp";
import localFont from "next/font/local";
import dynamic from "next/dynamic";
import Image from "next/image";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import styles from "./tema-speakeasy.module.css";

const inter = localFont({
  src: [
    { path: "../../../../public/fonts/inter/300-normal.woff2", weight: "300", style: "normal" },
    { path: "../../../../public/fonts/inter/400-normal.woff2", weight: "400", style: "normal" },
  ],
  display: "swap",
});

const cormorant = localFont({
  src: [
    { path: "../../../../public/fonts/cormorant-garamond/300-normal.woff2", weight: "300", style: "normal" },
    { path: "../../../../public/fonts/cormorant-garamond/400-normal.woff2", weight: "400", style: "normal" },
    { path: "../../../../public/fonts/cormorant-garamond/600-normal.woff2", weight: "600", style: "normal" },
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

/** Accent fixo do Speakeasy — latão/âmbar, independente da paleta do cliente. */
const SPEAKEASY_ACCENT = "#C9A24B";

const SERVICOS_INICIAL = 6;
const AVALIACOES_MAX = 4;

const DIA_ORDER = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"] as const;

const DIA_MAP: Record<number, string> = {
  0: "Dom",
  1: "Seg",
  2: "Ter",
  3: "Qua",
  4: "Qui",
  5: "Sex",
  6: "Sáb",
};

const HIGHLIGHTS = [
  {
    title: "Ambiente reservado",
    desc: "Um espaço íntimo, longe do ruído. Só quem entra, entende.",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1">
        <path d="M3 21h18M5 21V7l7-4 7 4v14M9 21v-6h6v6" />
      </svg>
    ),
  },
  {
    title: "Atendimento personalizado",
    desc: "Cada visita é um ritual. Você não é mais um na fila.",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1">
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21c0-4 3.5-7 8-7s8 3 8 7" />
      </svg>
    ),
  },
  {
    title: "Bons momentos",
    desc: "Onde conversas importam tanto quanto o resultado.",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1">
        <path d="M12 2l2.4 7.4H22l-6 4.6 2.3 7L12 16.8 5.7 21l2.3-7-6-4.6h7.6z" />
      </svg>
    ),
  },
] as const;

type NavItem = { id: string; label: string };

function getThemeVars(): CSSProperties {
  return {
    "--accent": SPEAKEASY_ACCENT,
    "--bg-speakeasy": "#0E0D0B",
    "--surface-speakeasy": "#2B1D14",
    "--surface-elevated": "#3A2A1E",
    "--text-speakeasy": "#F0EDE8",
    "--text-muted-speakeasy": "rgba(240, 237, 232, 0.45)",
    "--border-speakeasy": "rgba(201, 162, 75, 0.15)",
    "--border-brass": "rgba(201, 162, 75, 0.25)",
  } as CSSProperties;
}

function expandDias(diasStr: string): string[] {
  const normalized = diasStr.trim();
  const rangeMatch = normalized.match(/^(\w+)\s*[–-]\s*(\w+)$/);
  if (rangeMatch) {
    const [, start, end] = rangeMatch;
    const si = DIA_ORDER.findIndex((d) => normalized.startsWith(d) || start === d);
    const ei = DIA_ORDER.indexOf(end as (typeof DIA_ORDER)[number]);
    if (si >= 0 && ei >= 0) {
      return [...DIA_ORDER.slice(si, ei + 1)];
    }
  }
  const single = DIA_ORDER.find((d) => normalized.startsWith(d));
  return single ? [single] : [normalized];
}

function parseHoraMinutos(horaStr: string): number {
  const match = horaStr.match(/(\d+)h(\d+)?/);
  if (!match) return 0;
  const h = Number(match[1]);
  const m = match[2] ? Number(match[2]) : 0;
  return h * 60 + m;
}

const MANIFESTO_FALLBACK = "Entre. Sente. Cuide da presença.";

function resumirSobre(sobre: string, maxLen = 140): string {
  const trimmed = sobre.trim();
  if (!trimmed) return "";

  const firstSentence = trimmed.match(/^[^.!?]+[.!?]?/)?.[0]?.trim();
  if (firstSentence && firstSentence.length <= maxLen) return firstSentence;
  if (trimmed.length <= maxLen) return trimmed;
  return `${trimmed.slice(0, maxLen).trimEnd()}…`;
}

function getStatusFuncionamento(
  horario: string | null,
): { aberto: boolean; label: string } | null {
  if (!horario?.trim()) return null;

  const now = new Date();
  const diaCurto = DIA_MAP[now.getDay()];
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  const segments = horario.split(",").map((s) => s.trim());

  for (const segment of segments) {
    const match = segment.match(
      /^(.+?)\s+(\d+h(?:\d+)?)\s*[–-]\s*(\d+h(?:\d+)?)$/,
    );
    if (!match) continue;

    const [, diasStr, , fimStr] = match;
    const dias = expandDias(diasStr);

    if (dias.includes(diaCurto)) {
      const inicio = parseHoraMinutos(match[2]);
      const fim = parseHoraMinutos(fimStr);
      const aberto = currentMinutes >= inicio && currentMinutes < fim;
      return {
        aberto,
        label: aberto
          ? `Aberto agora · Fecha às ${fimStr}`
          : `Fechado · Abre às ${match[2]}`,
      };
    }
  }

  return { aberto: false, label: "Fechado hoje" };
}

function useScrollHeader() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 80);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return scrolled;
}

function useInView<T extends HTMLElement>(_threshold = 0) {
  const ref = useRef<T | null>(null);
  // Dados sempre visíveis — não depender de IntersectionObserver para opacity.
  return { ref, visible: true };
}

function SpeakeasyNav({
  nome,
  logo,
  loginPath,
  navItems,
}: {
  nome: string;
  logo: string | null;
  loginPath: string;
  navItems: NavItem[];
}) {
  const scrolled = useScrollHeader();
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = useCallback(() => setMenuOpen(false), []);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeMenu();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [menuOpen, closeMenu]);

  return (
    <>
      <nav
        className={`${styles.nav} ${scrolled ? styles.navScrolled : ""} ${menuOpen ? styles.menuOpen : ""}`}
        aria-label="Navegação principal"
      >
        {logo ? (
          <Image
            src={logo}
            alt={nome}
            width={260}
            height={60}
            className={styles.navLogo}
          />
        ) : (
          <span className={`${inter.className} ${styles.navName}`}>{nome}</span>
        )}

        <div className={styles.navLinks}>
          {navItems.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              className={`${inter.className} ${styles.navLink}`}
            >
              {item.label}
            </a>
          ))}
        </div>

        <AgendarCta
          loginPath={loginPath}
          className={`${inter.className} ${styles.navCta}`}
        >
          Agendar
        </AgendarCta>

        <button
          type="button"
          className={styles.menuToggle}
          aria-label={menuOpen ? "Fechar menu" : "Abrir menu"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((v) => !v)}
        >
          <span className={styles.menuBar} />
          <span className={styles.menuBar} />
          <span className={styles.menuBar} />
        </button>
      </nav>

      <div
        className={`${styles.mobileMenu} ${menuOpen ? styles.mobileMenuOpen : ""}`}
        aria-hidden={!menuOpen}
      >
        {navItems.map((item) => (
          <a
            key={item.id}
            href={`#${item.id}`}
            className={`${inter.className} ${styles.mobileNavLink}`}
            onClick={closeMenu}
          >
            {item.label}
          </a>
        ))}
        <div onClick={closeMenu}>
          <AgendarCta
            loginPath={loginPath}
            className={`${inter.className} ${styles.btnPrimary}`}
          >
            Agendar horário
          </AgendarCta>
        </div>
      </div>
    </>
  );
}

function ServicoMenuRow({
  servico,
  index,
}: {
  servico: TenantPublicPageProps["servicos"][number];
  index: number;
}) {
  const { ref, visible } = useInView<HTMLButtonElement>();

  return (
    <ServicoExpandivel
      servico={servico}
      trigger={({ open, toggle }) => (
        <button
          type="button"
          ref={ref}
          onClick={toggle}
          aria-expanded={open}
          className={`${styles.menuRow} ${visible ? styles.menuRowVisible : ""}`}
          style={visible ? { transitionDelay: `${index * 50}ms` } : undefined}
          role="row"
        >
          <div role="cell">
            <ServicoIconInline
              iconeSlug={servico.iconeSlug}
              nome={servico.nome}
              size={22}
            />
            <span className={`${cormorant.className} ${styles.menuName}`}>
              {servico.nome}
            </span>
            {servico.descricao ? (
              <span className={`${inter.className} ${styles.menuDesc}`}>
                {servico.descricao}
              </span>
            ) : null}
          </div>
          <span className={`${inter.className} ${styles.menuDuration}`}>
            {formatarDuracao(servico.duracaoMinutos)}
          </span>
          <span className={`${cormorant.className} ${styles.menuPrice}`}>
            {formatarMoeda(servico.preco)}
          </span>
        </button>
      )}
    />
  );
}

function ProfissionalCard({
  profissional,
  index,
}: {
  profissional: TenantPublicPageProps["profissionais"][number];
  index: number;
}) {
  const { visible } = useInView<HTMLDivElement>();

  return (
    <ProfissionalHotspot
      profissional={profissional}
      className={`${styles.proCard} ${visible ? styles.proCardVisible : ""}`}
      style={visible ? { transitionDelay: `${index * 80}ms` } : undefined}
    >
      {profissional.foto ? (
        <Image
          src={profissional.foto}
          alt={profissional.nome}
          width={600}
          height={800}
          className={styles.proPhoto}
        />
      ) : (
        <div className={`${cormorant.className} ${styles.proPhotoPlaceholder}`}>
          {profissional.nome.charAt(0).toUpperCase()}
        </div>
      )}
      <div className={styles.proOverlay} aria-hidden />
      <div className={styles.proInfo}>
        <h3 className={`${cormorant.className} ${styles.proName}`}>
          {profissional.nome}
        </h3>
        <p className={`${inter.className} ${styles.proSpecialty}`}>
          {profissional.especialidade}
        </p>
      </div>
    </ProfissionalHotspot>
  );
}

function ProdutoItem({
  produto,
  index,
}: {
  produto: TenantPublicPageProps["produtos"][number];
  index: number;
}) {
  const { visible } = useInView<HTMLDivElement>();

  return (
    <ProdutoHotspot
      produto={produto}
      className={`${styles.prodItem} ${visible ? styles.prodItemVisible : ""}`}
      style={visible ? { transitionDelay: `${index * 60}ms` } : undefined}
    >
      <div className={styles.prodImage}>
        {produto.foto ? (
          <Image
            src={produto.foto}
            alt={produto.nome}
            width={400}
            height={400}
          />
        ) : (
          <div className={styles.prodPlaceholder}>◆</div>
        )}
      </div>
      <h4 className={`${cormorant.className} ${styles.prodName}`}>
        {produto.nome}
      </h4>
      <p className={`${inter.className} ${styles.prodPrice}`}>
        {produto.emPromocao ? (
          <span className={styles.prodPriceOld}>
            {formatarMoeda(produto.precoVenda)}
          </span>
        ) : null}
        {formatarMoeda(produto.precoAtual)}
      </p>
    </ProdutoHotspot>
  );
}

function PlanoMembership({
  plano,
  index,
}: {
  plano: TenantPublicPageProps["planos"][number];
  index: number;
}) {
  const { ref, visible } = useInView<HTMLDivElement>();

  const periodo =
    plano.duracaoDias >= 28 && plano.duracaoDias <= 31
      ? "/mês"
      : plano.duracaoDias === 7
        ? "/semana"
        : plano.duracaoDias >= 360
          ? "/ano"
          : `/${plano.duracaoDias} dias`;

  return (
    <div
      ref={ref}
      className={`${styles.planoCard} ${visible ? styles.planoCardVisible : ""}`}
      style={visible ? { transitionDelay: `${index * 100}ms` } : undefined}
    >
      <h3 className={`${cormorant.className} ${styles.planoName}`}>
        {plano.nome}
      </h3>
      <p className={`${inter.className} ${styles.planoPrice}`}>
        {formatarMoeda(plano.preco)}
        {periodo}
      </p>
      {plano.descricao ? (
        <p className={`${inter.className} ${styles.planoDesc}`}>
          {plano.descricao}
        </p>
      ) : null}
      {plano.servicos.length > 0 ? (
        <ul className={styles.planoBenefits}>
          {plano.servicos.map((s) => (
            <li key={s.id} className={`${inter.className} ${styles.planoBenefit}`}>
              <svg
                className={styles.planoBenefitIcon}
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                aria-hidden
              >
                <path d="M3 8l3.5 3.5L13 4" />
              </svg>
              {s.nome}
            </li>
          ))}
          {plano.limiteUsos ? (
            <li className={`${inter.className} ${styles.planoBenefit}`}>
              <svg
                className={styles.planoBenefitIcon}
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                aria-hidden
              >
                <path d="M3 8l3.5 3.5L13 4" />
              </svg>
              Até {plano.limiteUsos} usos no período
            </li>
          ) : (
            <li className={`${inter.className} ${styles.planoBenefit}`}>
              <svg
                className={styles.planoBenefitIcon}
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                aria-hidden
              >
                <path d="M3 8l3.5 3.5L13 4" />
              </svg>
              Uso ilimitado no período
            </li>
          )}
        </ul>
      ) : null}
    </div>
  );
}

function AvaliacaoQuote({
  avaliacao,
  index,
}: {
  avaliacao: TenantPublicPageProps["avaliacoes"][number];
  index: number;
}) {
  const { ref, visible } = useInView<HTMLElement>();

  return (
    <article
      ref={ref}
      className={`${styles.avaliacaoItem} ${visible ? styles.avaliacaoItemVisible : ""}`}
      style={visible ? { transitionDelay: `${index * 80}ms` } : undefined}
    >
      <p className={`${cormorant.className} ${styles.avaliacaoQuote}`} aria-hidden>
        &ldquo;
      </p>
      <div className={styles.avaliacaoStars} aria-label={`${avaliacao.nota} de 5`}>
        {Array.from({ length: 5 }, (_, i) => (
          <span
            key={i}
            className={`${styles.star} ${i >= avaliacao.nota ? styles.starEmpty : ""}`}
          >
            ●
          </span>
        ))}
      </div>
      <p className={`${cormorant.className} ${styles.avaliacaoText}`}>
        {avaliacao.comentario}
      </p>
      <p className={`${inter.className} ${styles.avaliacaoAuthor}`}>
        {avaliacao.autorNome} · {formatarData(avaliacao.criadaEm)}
      </p>
    </article>
  );
}

export function TemaSpeakeasy({
  nome,
  sobre,
  fraseManifesto,
  logo,
  fotoCapa,
  fotosHero,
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
  mostrarWhatsapp,
  mostrarRedesSociais,
}: TenantPublicPageProps) {
  const themeVars = getThemeVars();
  const heroPhotos = resolveHeroPhotos(fotosHero, fotoCapa);
  const heroImage = heroPhotos[0] ?? fotoCapa;
  const manifesto = fraseManifesto?.trim() || MANIFESTO_FALLBACK;
  const sobreResumo = resumirSobre(sobre);
  const temMapa = latitude !== null && longitude !== null;
  const redes = resolverRedesSociaisPublicas({
    instagram,
    facebook,
    tiktok,
    youtube,
    siteUrl,
  });
  const status = getStatusFuncionamento(horarioFuncionamento);
  const [servicosExpandidos, setServicosExpandidos] = useState(false);

  const experienciaRef = useInView<HTMLElement>();
  const anoAtual = new Date().getFullYear();

  const ambienteFoto =
    fotoCapa ?? (fotosHero.length > 1 ? fotosHero[1] : fotosHero[0]) ?? null;

  const navItems: NavItem[] = [];
  if (sobre.trim()) navItems.push({ id: "experiencia", label: "Experiência" });
  if (mostrarServicos && servicos.length > 0)
    navItems.push({ id: "servicos", label: "Serviços" });
  if (mostrarProfissionais && profissionais.length > 0)
    navItems.push({ id: "profissionais", label: "Mestres" });
  if (produtos.length > 0) navItems.push({ id: "produtos", label: "Produtos" });
  if (planos.length > 0) navItems.push({ id: "planos", label: "Clube" });
  if (mostrarAvaliacoes && avaliacoes.length > 0)
    navItems.push({ id: "avaliacoes", label: "Depoimentos" });
  if (mostrarEndereco && temMapa)
    navItems.push({ id: "localizacao", label: "Local" });

  const servicosVisiveis = servicosExpandidos
    ? servicos
    : servicos.slice(0, SERVICOS_INICIAL);
  const temMaisServicos = servicos.length > SERVICOS_INICIAL;

  const whatsappLink =
    mostrarWhatsapp && telefone
      ? buildWhatsAppLink(
          telefone,
          `Olá! Gostaria de mais informações sobre a ${nome}.`,
        )
      : "";

  const mapsUrl =
    latitude !== null && longitude !== null
      ? `https://www.google.com/maps?q=${latitude},${longitude}`
      : "";

  const enderecoExibicao = enderecoFormatado ?? endereco;

  return (
    <div className={`${inter.className} ${styles.root}`} style={themeVars}>
      <div className={styles.accentLine} aria-hidden />

      <SpeakeasyNav
        nome={nome}
        logo={logo}
        loginPath={loginPath}
        navItems={navItems}
      />

      {/* ── Hero split vertical ── */}
      <section className={styles.hero} aria-label="Capa">
        <div className={styles.heroSplit}>
          <div className={styles.heroPanel}>
            <div className={styles.heroPanelTexture} aria-hidden />
            <div className={styles.heroPanelContent}>
              {logo ? (
                <Image
                  src={logo}
                  alt=""
                  width={120}
                  height={36}
                  className={styles.heroLogo}
                  priority
                />
              ) : null}
              <p className={`${inter.className} ${styles.heroLabel}`}>
                CLUBE PRIVADO
              </p>
              <h1 className={`${cormorant.className} ${styles.heroName}`}>
                {nome}
              </h1>
              <p className={`${cormorant.className} ${styles.heroManifesto}`}>
                {manifesto}
              </p>
              {sobreResumo ? (
                <p className={`${inter.className} ${styles.heroAbout}`}>
                  {sobreResumo}
                </p>
              ) : null}
              <div className={styles.heroRule} aria-hidden />
              <div className={styles.heroCtas}>
                <AgendarCta loginPath={loginPath} className={styles.btnPrimary}>
                  Agendar horário
                </AgendarCta>
                {whatsappLink ? (
                  <a
                    href={whatsappLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.btnSecondary}
                  >
                    Falar no WhatsApp
                  </a>
                ) : null}
              </div>
              {status ? (
                <p
                  className={`${inter.className} ${styles.heroStatus} ${status.aberto ? styles.heroStatusOpen : ""}`}
                >
                  {status.aberto ? (
                    <span className={styles.heroStatusDot} aria-hidden />
                  ) : null}
                  {status.aberto ? "Aberto agora" : "Fechado hoje"}
                </p>
              ) : null}
            </div>
            <div className={styles.scrollIndicator}>
              <div className={styles.scrollLine} aria-hidden />
              <span className={`${inter.className} ${styles.scrollText}`}>
                descer
              </span>
            </div>
          </div>

          <div className={styles.heroPhoto}>
            {heroImage ? (
              <>
                <Image
                  src={heroImage}
                  alt={`Ambiente ${nome}`}
                  fill
                  priority
                  sizes="(max-width: 767px) 100vw, 55vw"
                  className={styles.heroPhotoImg}
                />
                <div className={styles.heroPhotoOverlay} aria-hidden />
                <div className={styles.heroPhotoFrame} aria-hidden />
                {horarioFuncionamento || enderecoExibicao ? (
                  <div className={`${inter.className} ${styles.heroFloatInfo}`}>
                    {horarioFuncionamento ? (
                      <span className={styles.heroFloatLine}>
                        {horarioFuncionamento.split(",")[0]?.trim()}
                      </span>
                    ) : null}
                    {enderecoExibicao ? (
                      <span className={styles.heroFloatLine}>
                        {enderecoExibicao}
                      </span>
                    ) : null}
                  </div>
                ) : null}
              </>
            ) : (
              <div className={styles.heroPhotoFallback} aria-hidden />
            )}
          </div>
        </div>
      </section>

      {/* ── Experiência ── */}
      {sobre.trim() ? (
        <>
          <div className={styles.sectionDivider} aria-hidden />
          <section
            id="experiencia"
            ref={experienciaRef.ref}
            className={`${styles.section} ${styles.experiencia} ${experienciaRef.visible ? styles.revealVisible : styles.reveal}`}
            aria-label="Experiência"
          >
            <div className={styles.sectionInner}>
              <div className={styles.experienciaGrid}>
                <div>
                  <p className={`${inter.className} ${styles.sectionLabel}`}>
                    A experiência
                  </p>
                  <h2 className={`${cormorant.className} ${styles.sectionTitle}`}>
                    Mais que um corte.
                    <br />
                    Um ritual de presença.
                  </h2>
                  <p className={`${inter.className} ${styles.experienciaText}`}>
                    {sobre}
                  </p>
                </div>
                {ambienteFoto ? (
                  <div className={styles.experienciaImage}>
                    <Image
                      src={ambienteFoto}
                      alt={`Ambiente ${nome}`}
                      width={800}
                      height={1000}
                    />
                    <div className={styles.experienciaImageOverlay} aria-hidden />
                  </div>
                ) : null}
              </div>
              <div className={styles.highlights}>
                {HIGHLIGHTS.map((h) => (
                  <div key={h.title} className={styles.highlight}>
                    <div className={styles.highlightIcon}>{h.icon}</div>
                    <h3 className={`${cormorant.className} ${styles.highlightTitle}`}>
                      {h.title}
                    </h3>
                    <p className={`${inter.className} ${styles.highlightDesc}`}>
                      {h.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </>
      ) : null}

      {/* ── Serviços ── */}
      {mostrarServicos && servicos.length > 0 ? (
        <>
          <div className={styles.sectionDivider} aria-hidden />
          <section
            id="servicos"
            className={`${styles.section} ${styles.servicos}`}
            aria-label="Serviços"
          >
            <div className={styles.sectionInner}>
              <p className={`${inter.className} ${styles.sectionLabel}`}>
                O cardápio
              </p>
              <h2 className={`${cormorant.className} ${styles.sectionTitle}`}>
                Serviços
              </h2>
              <div role="table" className={styles.menuTable}>
                <div
                  role="row"
                  className={`${inter.className} ${styles.menuHead}`}
                >
                  <span role="columnheader">Serviço</span>
                  <span role="columnheader">Duração</span>
                  <span role="columnheader">Valor</span>
                </div>
                {servicosVisiveis.map((servico, index) => (
                  <ServicoMenuRow
                    key={servico.id}
                    servico={servico}
                    index={index}
                  />
                ))}
              </div>
              {temMaisServicos && !servicosExpandidos ? (
                <button
                  type="button"
                  className={`${inter.className} ${styles.menuMore}`}
                  onClick={() => setServicosExpandidos(true)}
                >
                  Ver todos os serviços
                </button>
              ) : null}
            </div>
          </section>
        </>
      ) : null}

      {/* ── Profissionais ── */}
      {mostrarProfissionais && profissionais.length > 0 ? (
        <>
          <div className={styles.sectionDivider} aria-hidden />
          <section
            id="profissionais"
            className={`${styles.section} ${styles.profissionais}`}
            aria-label="Profissionais"
          >
            <div className={styles.sectionInner}>
              <p className={`${inter.className} ${styles.sectionLabel}`}>
                Curadoria
              </p>
              <h2 className={`${cormorant.className} ${styles.sectionTitle}`}>
                Os mestres
              </h2>
              <div className={styles.proGrid}>
                {profissionais.map((profissional, index) => (
                  <ProfissionalCard
                    key={profissional.id}
                    profissional={profissional}
                    index={index}
                  />
                ))}
              </div>
            </div>
          </section>
        </>
      ) : null}

      {/* ── Produtos ── */}
      {produtos.length > 0 ? (
        <>
          <div className={styles.sectionDivider} aria-hidden />
          <section
            id="produtos"
            className={`${styles.section} ${styles.produtos}`}
            aria-label="Produtos"
          >
            <div className={styles.sectionInner}>
              <p className={`${inter.className} ${styles.sectionLabel}`}>
                Seleção
              </p>
              <h2 className={`${cormorant.className} ${styles.sectionTitle}`}>
                Produtos
              </h2>
              <div className={styles.prodGrid}>
                {produtos.map((produto, index) => (
                  <ProdutoItem
                    key={produto.id}
                    produto={produto}
                    index={index}
                  />
                ))}
              </div>
            </div>
          </section>
        </>
      ) : null}

      {/* ── Planos / Membership ── */}
      {planos.length > 0 ? (
        <>
          <div className={styles.sectionDivider} aria-hidden />
          <section
            id="planos"
            className={`${styles.section} ${styles.planos}`}
            aria-label="Clube"
          >
            <div className={styles.sectionInner}>
              <p className={`${inter.className} ${styles.sectionLabel}`}>
                Membership
              </p>
              <h2 className={`${cormorant.className} ${styles.sectionTitle}`}>
                O clube
              </h2>
              <p className={`${inter.className} ${styles.planosIntro}`}>
                Vantagens exclusivas para membros. Um convite para quem valoriza
                presença, consistência e tratamento diferenciado.
              </p>
              <div className={styles.planosGrid}>
                {planos.map((plano, index) => (
                  <PlanoMembership key={plano.id} plano={plano} index={index} />
                ))}
              </div>
            </div>
          </section>
        </>
      ) : null}

      <PortfolioTrabalhosSecao
        itens={portfolioItens}
        mostrarProfissional={profissionais.length > 1}
      />

      {/* ── Avaliações ── */}
      {mostrarAvaliacoes && avaliacoes.length > 0 ? (
        <>
          <div className={styles.sectionDivider} aria-hidden />
          <section
            id="avaliacoes"
            className={`${styles.section} ${styles.avaliacoes}`}
            aria-label="Depoimentos"
          >
            <div className={styles.sectionInner}>
              <p className={`${inter.className} ${styles.sectionLabel}`}>
                Depoimentos
              </p>
              <h2 className={`${cormorant.className} ${styles.sectionTitle}`}>
                O que dizem
              </h2>
              <div className={styles.avaliacoesList}>
                {avaliacoes.slice(0, AVALIACOES_MAX).map((avaliacao, index) => (
                  <AvaliacaoQuote
                    key={avaliacao.id}
                    avaliacao={avaliacao}
                    index={index}
                  />
                ))}
              </div>
            </div>
          </section>
        </>
      ) : null}

      {/* ── Localização ── */}
      {mostrarEndereco && temMapa && latitude !== null && longitude !== null ? (
        <>
          <div className={styles.sectionDivider} aria-hidden />
          <section
            id="localizacao"
            className={`${styles.section} ${styles.localizacao}`}
            aria-label="Localização"
          >
            <div className={styles.sectionInner}>
              <p className={`${inter.className} ${styles.sectionLabel}`}>
                O endereço
              </p>
              <h2 className={`${cormorant.className} ${styles.sectionTitle}`}>
                Como nos encontrar
              </h2>
              <div className={styles.localGrid}>
                <div className={styles.localInfo}>
                  {enderecoExibicao ? (
                    <p className={`${cormorant.className} ${styles.localAddress}`}>
                      {enderecoExibicao}
                    </p>
                  ) : null}
                  {horarioFuncionamento ? (
                    <div>
                      <span className={styles.localHorarioLabel}>
                        Horário
                      </span>
                      <p className={`${inter.className} ${styles.localHorario}`}>
                        {horarioFuncionamento}
                      </p>
                    </div>
                  ) : null}
                  {mapsUrl ? (
                    <a
                      href={mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`${inter.className} ${styles.localCta}`}
                    >
                      Como chegar →
                    </a>
                  ) : null}
                  {mostrarRedesSociais && redes.length > 0 ? (
                    <div className={styles.redesRow}>
                      {redes.map((rede) => {
                        const Icon = SOCIAL_ICONS[rede.tipo];
                        return (
                          <a
                            key={rede.tipo}
                            href={rede.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={styles.redeLink}
                            title={rede.label}
                            aria-label={rede.label}
                          >
                            <Icon className={styles.redeIcon} />
                          </a>
                        );
                      })}
                    </div>
                  ) : null}
                </div>
                <div className={styles.mapWrap}>
                  <div className={styles.mapFilter}>
                    <LeafletMapLazy
                      latitude={latitude}
                      longitude={longitude}
                      readOnly
                      className="h-full w-full border-0"
                    />
                  </div>
                </div>
              </div>
            </div>
          </section>
        </>
      ) : null}

      {/* ── CTA Final ── */}
      <section className={styles.ctaFinal} aria-label="Convite">
        <div className={styles.ctaFinalGlow} aria-hidden />
        <div className={styles.ctaFinalInner}>
          <p className={`${cormorant.className} ${styles.ctaFinalPhrase}`}>
            Entre. Sente.
            <br />
            Cuide da presença.
          </p>
          <AgendarCta loginPath={loginPath} className={styles.btnPrimary}>
            Agendar horário
          </AgendarCta>
        </div>
      </section>

      <StoreFaqGaleriaSections faqs={faqs} galeria={galeriaFotos} />

      {/* ── Footer ── */}
      <footer className={styles.footer}>
        {logo ? (
          <Image
            src={logo}
            alt=""
            width={100}
            height={28}
            className={styles.footerLogo}
          />
        ) : null}
        <p className={`${inter.className} ${styles.footerText}`}>
          © {anoAtual} {nome}
        </p>
        <p className={`${inter.className} ${styles.footerText}`}>
          <a href="#" className={styles.footerLink}>
            Política de Privacidade
          </a>
          {" · "}
          Powered by Vellum IA
        </p>
      </footer>
    </div>
  );
}
