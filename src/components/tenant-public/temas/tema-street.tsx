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
import { eyebrowPublico, vocabDe } from "@/lib/nicho-vocabulario";
import { textosDoSegmento } from "@/lib/segmento-textos";
import { formatarData, formatarMoeda } from "@/lib/format";
import { resolveHeroPhotos } from "@/lib/hero-effects";
import { resolverRedesSociaisPublicas } from "@/lib/redes-sociais";
import { buildWhatsAppLink } from "@/lib/whatsapp";
import localFont from "next/font/local";
import dynamic from "next/dynamic";

const LeafletMapLazy = dynamic(
  () =>
    import("@/components/maps/leaflet-map").then((module) => ({
      default: module.LeafletMapView,
    })),
  { ssr: false },
);
import Image from "next/image";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type TouchEvent,
} from "react";
import styles from "./tema-street.module.css";

const inter = localFont({
  src: [
    { path: "../../../../public/fonts/inter/400-normal.woff2", weight: "400", style: "normal" },
    { path: "../../../../public/fonts/inter/500-normal.woff2", weight: "500", style: "normal" },
  ],
  display: "swap",
});

const spaceGrotesk = localFont({
  src: [
    { path: "../../../../public/fonts/space-grotesk/700-normal.woff2", weight: "700", style: "normal" },
  ],
  display: "swap",
});

const SERVICOS_INICIAL = 8;
const PRODUTOS_INICIAL = 8;
const PROS_CAROUSEL_MIN = 9;

type FaqItem = { id: string; question: string; answer: ReactNode | string };

function truncate(text: string, max: number) {
  const trimmed = text.trim();
  if (!trimmed) return "";
  if (trimmed.length <= max) return trimmed;
  return `${trimmed.slice(0, max).trimEnd()}…`;
}

function SplitTitle({
  text,
  className,
}: {
  text: string;
  className?: string;
}) {
  const words = text.trim().split(/\s+/);
  const first = words[0] ?? "";
  const rest = words.slice(1).join(" ");

  return (
    <h2 className={className}>
      <span className={styles.titleAccent}>{first}</span>
      {rest ? <span className={styles.titleRest}> {rest}</span> : null}
    </h2>
  );
}

function useScrollHeader() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return scrolled;
}

function useInView<T extends HTMLElement>() {
  const [visible, setVisible] = useState(true);
  const [node, setNode] = useState<T | null>(null);
  const ref = useCallback((el: T | null) => setNode(el), []);

  useEffect(() => {
    if (!node) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setVisible(true);
      return;
    }
    const rect = node.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.92 && rect.bottom > 0) {
      setVisible(true);
      return;
    }
    setVisible(false);
    const fallback = window.setTimeout(() => setVisible(true), 1200);
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
          }
        }
      },
      { threshold: 0.08, rootMargin: "0px 0px -4% 0px" },
    );
    observer.observe(node);
    return () => {
      window.clearTimeout(fallback);
      observer.disconnect();
    };
  }, [node]);

  return { ref, visible };
}

function buildFaqItems({
  horarioFuncionamento,
  servicos,
  loginPath,
  enderecoExibicao,
  telefone,
  mostrarTelefone,
  mapsUrl,
  nome,
}: {
  horarioFuncionamento: string | null;
  servicos: TenantPublicPageProps["servicos"];
  loginPath: string;
  enderecoExibicao: string | null;
  telefone: string | null;
  mostrarTelefone: boolean;
  mapsUrl: string | null;
  nome: string;
}): FaqItem[] {
  const items: FaqItem[] = [];

  if (horarioFuncionamento?.trim()) {
    items.push({
      id: "hours",
      question: "Qual o horário de funcionamento?",
      answer: horarioFuncionamento,
    });
  }

  if (servicos.length > 0) {
    const listed = servicos.slice(0, 6).map((s) => s.nome);
    const tail =
      servicos.length > 6 ? ` e mais ${servicos.length - 6} serviços` : "";
    items.push({
      id: "services",
      question: "Quais serviços vocês oferecem?",
      answer: `${nome} oferece ${listed.join(", ")}${tail}. Cada atendimento inclui consulta e acabamento sob medida.`,
    });
  }

  items.push({
    id: "booking",
    question: "Como faço para agendar?",
    answer: (
      <>
        Agende online pelo nosso portal —{" "}
        <Link href={loginPath}>clique aqui para reservar</Link>. Aceitamos
        encaixes quando houver disponibilidade.
      </>
    ),
  });

  if (enderecoExibicao?.trim()) {
    items.push({
      id: "location",
      question: "Onde vocês ficam?",
      answer: mapsUrl ? (
        <>
          {enderecoExibicao}.{" "}
          <a href={mapsUrl} target="_blank" rel="noopener noreferrer">
            Ver no Google Maps
          </a>
          .
        </>
      ) : (
        enderecoExibicao
      ),
    });
  }

  if (mostrarTelefone && telefone?.trim()) {
    items.push({
      id: "phone",
      question: "Posso ligar ou mandar mensagem?",
      answer: (
        <>
          Sim — fale conosco pelo{" "}
          <a href={`tel:${telefone.replace(/\s/g, "")}`}>{telefone}</a>.
        </>
      ),
    });
  }

  return items.slice(0, 5);
}

function FaqAccordion({ items }: { items: FaqItem[] }) {
  const [openId, setOpenId] = useState<string | null>(items[0]?.id ?? null);

  if (items.length === 0) return null;

  return (
    <div className={styles.faqList}>
      {items.map((item) => {
        const isOpen = openId === item.id;
        return (
          <div key={item.id} className={styles.faqItem}>
            <button
              type="button"
              className={`${styles.faqTrigger} ${spaceGrotesk.className} ${
                isOpen ? styles.faqTriggerOpen : ""
              }`}
              aria-expanded={isOpen}
              onClick={() => setOpenId(isOpen ? null : item.id)}
            >
              <span className={styles.faqQuestion}>{item.question}</span>
              <span className={styles.faqIcon} aria-hidden>
                {isOpen ? "−" : "+"}
              </span>
            </button>
            {isOpen ? (
              <div className={styles.faqAnswer}>
                {typeof item.answer === "string" ? (
                  <p>{item.answer}</p>
                ) : (
                  <p>{item.answer}</p>
                )}
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

function DepoimentosCarousel({
  avaliacoes,
}: {
  avaliacoes: TenantPublicPageProps["avaliacoes"];
}) {
  const [index, setIndex] = useState(0);
  const touchStartX = useRef<number | null>(null);
  const paused = useRef(false);
  const atual = avaliacoes[index];

  const go = useCallback(
    (dir: -1 | 1) => {
      setIndex((prev) => (prev + dir + avaliacoes.length) % avaliacoes.length);
    },
    [avaliacoes.length],
  );

  useEffect(() => {
    if (avaliacoes.length < 2) return;
    const id = window.setInterval(() => {
      if (!paused.current) go(1);
    }, 5000);
    return () => window.clearInterval(id);
  }, [avaliacoes.length, go]);

  if (!atual) return null;

  const onTouchStart = (e: TouchEvent) => {
    touchStartX.current = e.changedTouches[0]?.clientX ?? null;
  };

  const onTouchEnd = (e: TouchEvent) => {
    const start = touchStartX.current;
    const end = e.changedTouches[0]?.clientX;
    touchStartX.current = null;
    if (start == null || end == null) return;
    const delta = end - start;
    if (Math.abs(delta) < 48) return;
    go(delta < 0 ? 1 : -1);
  };

  return (
    <div
      className={styles.depoimentoWrap}
      onMouseEnter={() => {
        paused.current = true;
      }}
      onMouseLeave={() => {
        paused.current = false;
      }}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      <article className={styles.depoimentoCard} aria-live="polite">
        <p className={styles.depoimentoQuote}>
          &ldquo;{atual.comentario}&rdquo;
        </p>
        <footer
          className={`${spaceGrotesk.className} ${styles.depoimentoAuthor}`}
        >
          — {atual.autorNome} · {formatarData(atual.criadaEm)}
        </footer>
        <p
          className={styles.depoimentoStars}
          aria-label={`${atual.nota} de 5`}
        >
          {"★".repeat(atual.nota)}
          {"☆".repeat(Math.max(0, 5 - atual.nota))}
        </p>
      </article>

      {avaliacoes.length > 1 ? (
        <div className={styles.depoimentoNav}>
          <button
            type="button"
            className={`${spaceGrotesk.className} ${styles.depoimentoBtn}`}
            aria-label="Depoimento anterior"
            onClick={() => go(-1)}
          >
            ←
          </button>
          <div className={styles.depoimentoDots}>
            {avaliacoes.map((item, i) => (
              <button
                key={item.id}
                type="button"
                aria-label={`Ir para depoimento ${i + 1}`}
                className={`${styles.depoimentoDot} ${
                  i === index ? styles.depoimentoDotActive : ""
                }`}
                onClick={() => setIndex(i)}
              />
            ))}
          </div>
          <button
            type="button"
            className={`${spaceGrotesk.className} ${styles.depoimentoBtn}`}
            aria-label="Próximo depoimento"
            onClick={() => go(1)}
          >
            →
          </button>
        </div>
      ) : null}
    </div>
  );
}

function ProfissionaisCarousel({
  profissionais,
}: {
  profissionais: TenantPublicPageProps["profissionais"];
}) {
  const trackRef = useRef<HTMLDivElement>(null);

  const scrollByCard = (dir: -1 | 1) => {
    const track = trackRef.current;
    if (!track) return;
    const card = track.querySelector<HTMLElement>(`.${styles.crewCarouselCard}`);
    const amount = card ? card.offsetWidth + 16 : 260;
    track.scrollBy({ left: dir * amount, behavior: "smooth" });
  };

  return (
    <div className={styles.crewCarousel}>
      <button
        type="button"
        className={`${spaceGrotesk.className} ${styles.crewCarouselBtn}`}
        aria-label="Profissionais anteriores"
        onClick={() => scrollByCard(-1)}
      >
        ←
      </button>
      <div ref={trackRef} className={styles.crewCarouselTrack}>
        {profissionais.map((profissional) => (
          <ProfissionalHotspot
            key={profissional.id}
            profissional={profissional}
            className={`${styles.crewCard} ${styles.crewCarouselCard}`}
          >
            {profissional.foto ? (
              <Image
                src={profissional.foto}
                alt={profissional.nome}
                fill
                sizes="260px"
                loading="lazy"
                className={styles.crewPhoto}
              />
            ) : (
              <div
                className={`${spaceGrotesk.className} ${styles.crewPlaceholder}`}
              >
                {profissional.nome.charAt(0).toUpperCase()}
              </div>
            )}
            <div className={styles.crewOverlay}>
              <h3 className={`${spaceGrotesk.className} ${styles.crewName}`}>
                {profissional.nome}
              </h3>
              {profissional.especialidade ? (
                <p className={styles.crewRole}>{profissional.especialidade}</p>
              ) : null}
            </div>
          </ProfissionalHotspot>
        ))}
      </div>
      <button
        type="button"
        className={`${spaceGrotesk.className} ${styles.crewCarouselBtn}`}
        aria-label="Próximos profissionais"
        onClick={() => scrollByCard(1)}
      >
        →
      </button>
    </div>
  );
}

function ServicosPortfolio({
  servicos,
  fallbackPhotos,
}: {
  servicos: TenantPublicPageProps["servicos"];
  fallbackPhotos: string[];
}) {
  const [expandidos, setExpandidos] = useState(false);
  const total = servicos.length;
  const visiveis = expandidos
    ? servicos
    : servicos.slice(0, SERVICOS_INICIAL);
  const temMais = total > SERVICOS_INICIAL && !expandidos;

  return (
    <>
      <div
        className={`${styles.servicosGrid} ${
          expandidos ? styles.servicosGridExpanded : ""
        }`}
      >
        {visiveis.map((servico, index) => {
          const imageSrc =
            servico.imagemUrl ??
            fallbackPhotos[index % Math.max(fallbackPhotos.length, 1)] ??
            null;
          const isNew = expandidos && index >= SERVICOS_INICIAL;

          return (
            <ServicoExpandivel
              key={servico.id}
              servico={servico}
              className={`${styles.servicoCard} ${
                isNew ? styles.servicoCardReveal : ""
              } ${!imageSrc ? styles.servicoCardNoPhoto : ""}`}
              trigger={({ toggle }) => (
                <button
                  type="button"
                  onClick={toggle}
                  className={styles.servicoCardTrigger}
                  style={{
                    position: "relative",
                    display: "block",
                    width: "100%",
                    height: "100%",
                    cursor: "pointer",
                    border: "none",
                    background: "transparent",
                    padding: 0,
                    font: "inherit",
                    color: "inherit",
                    textAlign: "inherit",
                  }}
                >
                  {imageSrc ? (
                    <>
                      <Image
                        src={imageSrc}
                        alt={servico.nome}
                        fill
                        sizes="(max-width: 700px) 50vw, 25vw"
                        loading={index < SERVICOS_INICIAL ? "eager" : "lazy"}
                        className={styles.servicoImg}
                      />
                      <div className={styles.servicoHover}>
                        <h3
                          className={`${spaceGrotesk.className} ${styles.servicoName}`}
                        >
                          {servico.nome}
                        </h3>
                        <p
                          className={`${spaceGrotesk.className} ${styles.servicoPrice}`}
                        >
                          {formatarMoeda(servico.preco)}
                        </p>
                      </div>
                    </>
                  ) : (
                    <div className={styles.servicoNoPhotoBody}>
                      <ServicoIconInline
                        iconeSlug={servico.iconeSlug}
                        nome={servico.nome}
                        size={28}
                      />
                      <h3
                        className={`${spaceGrotesk.className} ${styles.servicoNoPhotoName}`}
                      >
                        {servico.nome}
                      </h3>
                      <p
                        className={`${spaceGrotesk.className} ${styles.servicoNoPhotoPrice}`}
                      >
                        {formatarMoeda(servico.preco)}
                      </p>
                    </div>
                  )}
                </button>
              )}
            />
          );
        })}
      </div>
      {temMais ? (
        <button
          type="button"
          className={`${spaceGrotesk.className} ${styles.loadMore}`}
          onClick={() => setExpandidos(true)}
        >
          Carregar mais ({total - SERVICOS_INICIAL})
        </button>
      ) : null}
    </>
  );
}

export function TemaStreet({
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
  mostrarTelefone,
  mostrarWhatsapp,
  mostrarRedesSociais,
  unidadeNicho,
  unidadeSubSegmento,
}: TenantPublicPageProps) {
  const v = vocabDe(unidadeNicho, unidadeSubSegmento);
  const heroEyebrow = eyebrowPublico(
    unidadeNicho,
    unidadeSubSegmento,
    "Barbearia · Street",
  );
  const heroPhotos = resolveHeroPhotos(fotosHero, fotoCapa);
  const heroImage = heroPhotos[0] ?? fotoCapa;
  const ano = new Date().getFullYear();

  const [produtosExpandidos, setProdutosExpandidos] = useState(false);

  const redes = resolverRedesSociaisPublicas({
    instagram,
    facebook,
    tiktok,
    youtube,
    siteUrl,
  });

  const enderecoExibicao = enderecoFormatado ?? endereco;
  const temMapa = latitude !== null && longitude !== null;
  const temEnderecoVisivel =
    mostrarEndereco && (temMapa || Boolean(enderecoExibicao));
  const temTelefoneVisivel = mostrarTelefone && Boolean(telefone);
  const whatsappLink =
    mostrarWhatsapp && telefone
      ? buildWhatsAppLink(
          telefone,
          `Olá! Gostaria de agendar na ${nome}.`,
        )
      : "";
  const mapsUrl = temMapa
    ? `https://www.google.com/maps?q=${latitude},${longitude}`
    : null;

  const faqItems = useMemo(
    () =>
      buildFaqItems({
        horarioFuncionamento,
        servicos,
        loginPath,
        enderecoExibicao,
        telefone,
        mostrarTelefone,
        mapsUrl,
        nome,
      }),
    [
      horarioFuncionamento,
      servicos,
      loginPath,
      enderecoExibicao,
      telefone,
      mostrarTelefone,
      mapsUrl,
      nome,
    ],
  );

  const temContato =
    temEnderecoVisivel ||
    temTelefoneVisivel ||
    Boolean(whatsappLink) ||
    Boolean(horarioFuncionamento) ||
    (mostrarRedesSociais && redes.length > 0) ||
    temMapa;

  const navItems = useMemo(() => {
    const items: Array<{ id: string; label: string }> = [];
    if (mostrarServicos && servicos.length > 0)
      items.push({
        id: "servicos",
        label: textosDoSegmento(unidadeNicho).streetServicosNav,
      });
    if (mostrarProfissionais && profissionais.length > 0)
      items.push({ id: "profissionais", label: "Equipe" });
    if (produtos.length > 0) items.push({ id: "produtos", label: "Loja" });
    if (faqItems.length > 0) items.push({ id: "faq", label: "FAQ" });
    if (mostrarAvaliacoes && avaliacoes.length > 0)
      items.push({ id: "depoimentos", label: "Depoimentos" });
    if (temContato) items.push({ id: "contato", label: "Contato" });
    return items;
  }, [
    mostrarServicos,
    servicos.length,
    mostrarProfissionais,
    profissionais.length,
    produtos.length,
    faqItems.length,
    mostrarAvaliacoes,
    avaliacoes.length,
    temContato,
  ]);

  const scrolled = useScrollHeader();
  const servicosRef = useInView<HTMLElement>();
  const crewRef = useInView<HTMLElement>();
  const produtosRef = useInView<HTMLElement>();

  const heroTagline =
    fraseManifesto?.trim() ||
    truncate(sobre, 120) ||
    "cortes de rua. zero concessões.";

  const servicoFallbackPhotos =
    heroPhotos.length > 0 ? heroPhotos : fotoCapa ? [fotoCapa] : [];

  const produtosVisiveis = produtosExpandidos
    ? produtos
    : produtos.slice(0, PRODUTOS_INICIAL);
  const temMaisProdutos =
    produtos.length > PRODUTOS_INICIAL && !produtosExpandidos;

  const prosCount = profissionais.length;
  const prosCarousel = prosCount >= PROS_CAROUSEL_MIN;

  return (
    <div className={`${inter.className} ${styles.root}`}>
      <header
        className={`${styles.header} ${scrolled ? styles.headerScrolled : ""}`}
      >
        <div className={styles.headerBrand}>
          {logo ? (
            <Image
              src={logo}
              alt={nome}
              width={260}
              height={60}
              className={styles.headerLogo}
            />
          ) : (
            <span className={`${spaceGrotesk.className} ${styles.headerName}`}>
              {nome}
            </span>
          )}
        </div>

        <nav className={styles.headerNav} aria-label="Seções">
          {navItems.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              className={`${spaceGrotesk.className} ${styles.headerNavLink}`}
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className={styles.headerActions}>
          <Link
            href={loginPath}
            className={`${spaceGrotesk.className} ${styles.headerLogin}`}
          >
            Entrar
          </Link>
        </div>
      </header>

      <section className={styles.hero} aria-label="Capa">
        <div className={styles.heroMedia}>
          {heroImage ? (
            <Image
              src={heroImage}
              alt={`Capa ${nome}`}
              fill
              priority
              sizes="100vw"
              className={styles.heroImg}
            />
          ) : (
            <div className={styles.heroFallback} aria-hidden />
          )}
          <div className={styles.heroOverlay} aria-hidden />
        </div>
        <div className={styles.heroStripe} aria-hidden />
        <div className={styles.heroContent}>
          <p className={`${spaceGrotesk.className} ${styles.heroEyebrow}`}>
            {heroEyebrow}
          </p>
          <h1 className={`${spaceGrotesk.className} ${styles.heroTitle}`}>
            {nome}
          </h1>
          <p className={styles.heroTagline}>{heroTagline}</p>
          <AgendarCta
            loginPath={loginPath}
            className={`${spaceGrotesk.className} ${styles.heroCta}`}
          >
            Agendar
          </AgendarCta>
        </div>
      </section>

      {mostrarServicos && servicos.length > 0 ? (
        <section
          id="servicos"
          ref={servicosRef.ref}
          className={`${styles.section} ${styles.sectionDark} ${
            servicosRef.visible ? styles.revealVisible : styles.reveal
          }`}
          aria-label="Serviços"
        >
          <div className={styles.sectionInner}>
            <div className={styles.servicosHeader}>
              <div>
                <p className={`${spaceGrotesk.className} ${styles.sectionLabel}`}>
                  Portfólio
                </p>
                <SplitTitle
                  text="Os cortes"
                  className={`${spaceGrotesk.className} ${styles.sectionTitle}`}
                />
              </div>
              <span
                className={`${spaceGrotesk.className} ${styles.servicosCount}`}
                aria-hidden
              >
                {String(servicos.length).padStart(2, "0")}
              </span>
            </div>

            <ServicosPortfolio
              servicos={servicos}
              fallbackPhotos={servicoFallbackPhotos}
            />
          </div>
        </section>
      ) : null}

      {mostrarProfissionais && profissionais.length > 0 ? (
        <section
          id="profissionais"
          ref={crewRef.ref}
          className={`${styles.section} ${styles.sectionSurface} ${
            crewRef.visible ? styles.revealVisible : styles.reveal
          }`}
          aria-label="Profissionais"
        >
          <div className={styles.sectionInner}>
            <p className={`${spaceGrotesk.className} ${styles.sectionLabel}`}>
              A equipe
            </p>
            <SplitTitle
              text="O coletivo"
              className={`${spaceGrotesk.className} ${styles.sectionTitle}`}
            />
            {prosCarousel ? (
              <ProfissionaisCarousel profissionais={profissionais} />
            ) : (
              <div
                className={styles.crewGrid}
                data-count={Math.min(prosCount, 8)}
              >
                {profissionais.map((profissional) => (
                  <ProfissionalHotspot
                    key={profissional.id}
                    profissional={profissional}
                    className={styles.crewCard}
                  >
                    {profissional.foto ? (
                      <Image
                        src={profissional.foto}
                        alt={profissional.nome}
                        fill
                        sizes="20vw"
                        loading="lazy"
                        className={styles.crewPhoto}
                      />
                    ) : (
                      <div
                        className={`${spaceGrotesk.className} ${styles.crewPlaceholder}`}
                      >
                        {profissional.nome.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className={styles.crewOverlay}>
                      <h3
                        className={`${spaceGrotesk.className} ${styles.crewName}`}
                      >
                        {profissional.nome}
                      </h3>
                      {profissional.especialidade ? (
                        <p className={styles.crewRole}>
                          {profissional.especialidade}
                        </p>
                      ) : null}
                    </div>
                  </ProfissionalHotspot>
                ))}
              </div>
            )}
          </div>
        </section>
      ) : null}

      {produtos.length > 0 ? (
        <section
          id="produtos"
          ref={produtosRef.ref}
          className={`${styles.section} ${styles.sectionDark} ${
            produtosRef.visible ? styles.revealVisible : styles.reveal
          }`}
          aria-label="Produtos"
        >
          <div className={styles.sectionInner}>
            <p className={`${spaceGrotesk.className} ${styles.sectionLabel}`}>
              Loja
            </p>
            <SplitTitle
              text="Os produtos"
              className={`${spaceGrotesk.className} ${styles.sectionTitle}`}
            />
            <div className={styles.produtosGrid}>
              {produtosVisiveis.map((produto) => (
                <ProdutoHotspot
                  key={produto.id}
                  produto={produto}
                  className={styles.produtoCard}
                >
                  {produto.foto ? (
                    <Image
                      src={produto.foto}
                      alt={produto.nome}
                      fill
                      sizes="25vw"
                      loading="lazy"
                      className={styles.produtoImg}
                    />
                  ) : (
                    <div className={styles.produtoPlaceholder} aria-hidden />
                  )}
                  <div className={styles.produtoInfo}>
                    <p
                      className={`${spaceGrotesk.className} ${styles.produtoName}`}
                    >
                      {produto.nome}
                    </p>
                    <p
                      className={`${spaceGrotesk.className} ${styles.produtoPrice}`}
                    >
                      {formatarMoeda(produto.precoAtual)}
                    </p>
                  </div>
                </ProdutoHotspot>
              ))}
            </div>
            {temMaisProdutos ? (
              <button
                type="button"
                className={`${spaceGrotesk.className} ${styles.loadMore}`}
                onClick={() => setProdutosExpandidos(true)}
              >
                Ver todos ({produtos.length})
              </button>
            ) : null}
          </div>
        </section>
      ) : null}

      {planos.length > 0 ? (
        <section className={`${styles.section} ${styles.sectionSurface}`} aria-label="Planos">
          <div className={styles.sectionInner}>
            <p className={`${spaceGrotesk.className} ${styles.sectionLabel}`}>
              Assinaturas
            </p>
            <SplitTitle
              text="Os planos"
              className={`${spaceGrotesk.className} ${styles.sectionTitle}`}
            />
            <div className={styles.planosGrid}>
              {planos.map((plano) => (
                <article key={plano.id} className={styles.planoCard}>
                  <h3 className={`${spaceGrotesk.className} ${styles.planoName}`}>
                    {plano.nome}
                  </h3>
                  {plano.descricao ? (
                    <p className={styles.planoDesc}>{plano.descricao}</p>
                  ) : null}
                  <p className={`${spaceGrotesk.className} ${styles.planoPrice}`}>
                    {formatarMoeda(plano.preco)}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {faqItems.length > 0 ? (
        <section
          id="faq"
          className={`${styles.section} ${styles.sectionDark}`}
          aria-label="Perguntas frequentes"
        >
          <div className={styles.sectionInner}>
            <p className={`${spaceGrotesk.className} ${styles.sectionLabel}`}>
              Info
            </p>
            <SplitTitle
              text="Perguntas frequentes"
              className={`${spaceGrotesk.className} ${styles.sectionTitle}`}
            />
            <FaqAccordion items={faqItems} />
          </div>
        </section>
      ) : null}

      <PortfolioTrabalhosSecao
        itens={portfolioItens}
        mostrarProfissional={profissionais.length > 1}
      />

      {mostrarAvaliacoes && avaliacoes.length > 0 ? (
        <section
          id="depoimentos"
          className={`${styles.section} ${styles.depoimentosSection}`}
          aria-label="Depoimentos"
        >
          <div className={styles.sectionInner}>
            <p className={`${spaceGrotesk.className} ${styles.sectionLabel}`}>
              Depoimentos
            </p>
            <SplitTitle
              text="Na rua"
              className={`${spaceGrotesk.className} ${styles.sectionTitle}`}
            />
            <DepoimentosCarousel avaliacoes={avaliacoes} />
          </div>
        </section>
      ) : null}

      <StoreFaqGaleriaSections
        faqs={faqs}
        galeria={galeriaFotos.length ? galeriaFotos : undefined}
      />

      {temContato ? (
        <section
          id="contato"
          className={`${styles.section} ${styles.contatoSection}`}
          aria-label="Contato"
        >
          <div className={styles.sectionInner}>
            <div className={styles.contatoCard}>
              <SplitTitle
                text="Fale conosco"
                className={`${spaceGrotesk.className} ${styles.contatoTitle}`}
              />
              <div className={styles.contatoGrid}>
                {temEnderecoVisivel && enderecoExibicao ? (
                  <div>
                    <p
                      className={`${spaceGrotesk.className} ${styles.contatoLabel}`}
                    >
                      Endereço
                    </p>
                    <p className={styles.contatoValue}>
                      {enderecoExibicao}
                      {mapsUrl ? (
                        <>
                          {" "}
                          ·{" "}
                          <a
                            href={mapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            Como chegar
                          </a>
                        </>
                      ) : null}
                    </p>
                  </div>
                ) : null}

                {horarioFuncionamento ? (
                  <div>
                    <p
                      className={`${spaceGrotesk.className} ${styles.contatoLabel}`}
                    >
                      Horários
                    </p>
                    <p className={styles.contatoValue}>
                      {horarioFuncionamento}
                    </p>
                  </div>
                ) : null}

                {temTelefoneVisivel && telefone ? (
                  <div>
                    <p
                      className={`${spaceGrotesk.className} ${styles.contatoLabel}`}
                    >
                      Telefone
                    </p>
                    <p className={styles.contatoValue}>
                      <a href={`tel:${telefone.replace(/\s/g, "")}`}>
                        {telefone}
                      </a>
                    </p>
                  </div>
                ) : null}

                {whatsappLink ? (
                  <div>
                    <p
                      className={`${spaceGrotesk.className} ${styles.contatoLabel}`}
                    >
                      WhatsApp
                    </p>
                    <p className={styles.contatoValue}>
                      <a
                        href={whatsappLink}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Chamar no WhatsApp
                      </a>
                    </p>
                  </div>
                ) : null}

                {mostrarRedesSociais && redes.length > 0 ? (
                  <div>
                    <p
                      className={`${spaceGrotesk.className} ${styles.contatoLabel}`}
                    >
                      Nos siga
                    </p>
                    <div className={styles.contatoSocial}>
                      {redes.map((rede) => {
                        const Icon = SOCIAL_ICONS[rede.tipo];
                        return (
                          <a
                            key={rede.tipo}
                            href={rede.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={styles.contatoSocialLink}
                            aria-label={rede.label}
                          >
                            <Icon />
                          </a>
                        );
                      })}
                    </div>
                  </div>
                ) : null}
              </div>

              {temMapa && latitude !== null && longitude !== null ? (
                <div className={styles.mapWrap}>
                  <LeafletMapLazy
                    latitude={latitude}
                    longitude={longitude}
                    readOnly
                    className="h-full w-full border-0"
                  />
                </div>
              ) : null}

              <AgendarCta
                loginPath={loginPath}
                className={`${spaceGrotesk.className} ${styles.contatoCta}`}
              >
                {v.ctaAgendarCurto}
              </AgendarCta>
            </div>
          </div>
        </section>
      ) : null}

      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <div className={styles.footerTop}>
            <div className={styles.footerBrandBlock}>
              {logo ? (
                <Image
                  src={logo}
                  alt={nome}
                  width={180}
                  height={36}
                  className={styles.footerLogo}
                />
              ) : (
                <p className={`${spaceGrotesk.className} ${styles.footerName}`}>
                  {nome}
                </p>
              )}
              <p className={styles.footerTagline}>Saia da multidão</p>
            </div>
          </div>
          <div className={`${spaceGrotesk.className} ${styles.footerBottom}`}>
            <span>
              © {ano} {nome}
            </span>
            <Link
              href="https://seu-dominio.invalid"
              target="_blank"
              rel="noopener noreferrer"
              className={styles.footerPowered}
            >
              Powered by Vellum IA
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
