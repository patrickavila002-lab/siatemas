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
import { textoPublico, vocabDe } from "@/lib/nicho-vocabulario";
import { textosDoSegmento } from "@/lib/segmento-textos";
import { formatarData, formatarMoeda } from "@/lib/format";
import { resolveHeroPhotos } from "@/lib/hero-effects";
import { resolverRedesSociaisPublicas } from "@/lib/redes-sociais";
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
  useRef,
  useState,
  type TouchEvent,
} from "react";
import styles from "./tema-studio.module.css";

const inter = localFont({
  src: [
    { path: "../../../../public/fonts/inter/400-normal.woff2", weight: "400", style: "normal" },
    { path: "../../../../public/fonts/inter/500-normal.woff2", weight: "500", style: "normal" },
    { path: "../../../../public/fonts/inter/600-normal.woff2", weight: "600", style: "normal" },
  ],
  display: "swap",
});

const SERVICOS_INICIAL = 6;
const SERVICOS_COM_CATEGORIA = 20;
const PRODUTOS_INICIAL = 8;
const PROS_CAROUSEL_MIN = 9;

const MARQUEE_FALLBACK = ["Corte", "Barba", "Estilo", "Cuidado", "Precisão"];

const notaFormatter = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

function truncate(text: string, max: number) {
  const trimmed = text.trim();
  if (!trimmed) return "";
  if (trimmed.length <= max) return trimmed;
  return `${trimmed.slice(0, max).trimEnd()}…`;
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

  const ref = useCallback((el: T | null) => {
    setNode(el);
  }, []);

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
    const fallback = window.setTimeout(() => setVisible(true), 1400);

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

function StudioHeader({
  nome,
  logo,
  loginPath,
}: {
  nome: string;
  logo: string | null;
  loginPath: string;
}) {
  const scrolled = useScrollHeader();

  return (
    <header
      className={`${styles.header} ${scrolled ? styles.headerScrolled : ""}`}
    >
      <div>
        {logo ? (
          <Image
            src={logo}
            alt={nome}
            width={260}
            height={60}
            className={styles.headerLogo}
            priority
          />
        ) : (
          <span className={styles.headerName}>{nome}</span>
        )}
      </div>
      <Link href={loginPath} className={styles.headerLogin}>
        Entrar
      </Link>
    </header>
  );
}

function HeroPhotoCircle({
  src,
  className,
  alt,
}: {
  src: string | null;
  className: string;
  alt: string;
}) {
  return (
    <div className={`${styles.heroPhoto} ${className}`}>
      {src ? (
        <Image
          src={src}
          alt={alt}
          fill
          sizes="220px"
          className={styles.heroPhotoImg}
        />
      ) : (
        <div className={styles.heroPhotoFallback} aria-hidden />
      )}
    </div>
  );
}

function buildMarqueeWords(
  servicos: TenantPublicPageProps["servicos"],
  fraseManifesto: string | null | undefined,
  fallback: string[],
) {
  const fromServicos = servicos
    .map((s) => s.nome.trim())
    .filter(Boolean);
  if (fromServicos.length >= 3) return fromServicos;

  const fromManifesto = fraseManifesto
    ?.split(/[·•|,/\-–—]/)
    .map((w) => w.trim())
    .filter((w) => w.length > 2 && w.length < 24);
  if (fromManifesto && fromManifesto.length >= 3) return fromManifesto;

  return fallback;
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
        <span className={styles.depoimentoQuoteMark} aria-hidden>
          “
        </span>
        <p className={styles.depoimentoText}>{atual.comentario}</p>
        <div className={styles.depoimentoAuthor}>
          <span className={styles.depoimentoAvatar} aria-hidden>
            {atual.autorNome.charAt(0).toUpperCase()}
          </span>
          <div>
            <p className={styles.depoimentoName}>{atual.autorNome}</p>
            <p className={styles.depoimentoMeta}>
              {formatarData(atual.criadaEm)} · {atual.nota}/5
            </p>
          </div>
        </div>
        <p className={styles.depoimentoStars} aria-label={`${atual.nota} de 5`}>
          {"★".repeat(atual.nota)}
          {"☆".repeat(Math.max(0, 5 - atual.nota))}
        </p>
      </article>

      {avaliacoes.length > 1 ? (
        <div className={styles.depoimentoNav}>
          <button
            type="button"
            className={styles.depoimentoBtn}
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
            className={styles.depoimentoBtn}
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
    const card = track.querySelector<HTMLElement>(`.${styles.proCard}`);
    const amount = card ? card.offsetWidth + 24 : 280;
    track.scrollBy({ left: dir * amount, behavior: "smooth" });
  };

  return (
    <div className={styles.proCarousel}>
      <button
        type="button"
        className={styles.proCarouselBtn}
        aria-label="Profissionais anteriores"
        onClick={() => scrollByCard(-1)}
      >
        ←
      </button>
      <div ref={trackRef} className={styles.proCarouselTrack}>
        {profissionais.map((profissional, i) => (
          <ProfissionalHotspot
            key={profissional.id}
            profissional={profissional}
            className={`${styles.proCard} ${styles.proCarouselCard} ${styles.revealItem}`}
            style={{ animationDelay: `${60 + Math.min(i, 5) * 80}ms` }}
          >
            <div className={styles.proPhotoWrap}>
              {profissional.foto ? (
                <Image
                  src={profissional.foto}
                  alt={profissional.nome}
                  fill
                  sizes="280px"
                  loading="lazy"
                  className={styles.proPhotoImg}
                />
              ) : (
                <div className={styles.proPhotoPlaceholder}>
                  {profissional.nome.charAt(0).toUpperCase()}
                </div>
              )}
              <div className={styles.proOverlay} aria-hidden />
            </div>
            <div className={styles.proBody}>
              <h3 className={styles.proName}>{profissional.nome}</h3>
              {profissional.especialidade ? (
                <p className={styles.proSpecialty}>{profissional.especialidade}</p>
              ) : null}
            </div>
          </ProfissionalHotspot>
        ))}
      </div>
      <button
        type="button"
        className={styles.proCarouselBtn}
        aria-label="Próximos profissionais"
        onClick={() => scrollByCard(1)}
      >
        →
      </button>
    </div>
  );
}

function ServicoCard({
  servico,
  index,
}: {
  servico: TenantPublicPageProps["servicos"][number];
  index: number;
}) {
  return (
    <ServicoExpandivel
      servico={servico}
      className={`${styles.servicoCard} ${styles.revealItem}`}
      trigger={({ open, toggle }) => (
        <button
          type="button"
          onClick={toggle}
          aria-expanded={open}
          className={styles.servicoCardTrigger}
          style={{
            width: "100%",
            textAlign: "left",
            cursor: "pointer",
            border: "none",
            background: "transparent",
            padding: 0,
            font: "inherit",
            color: "inherit",
            animationDelay: `${60 + Math.min(index, 5) * 80}ms`,
          }}
        >
          <div className={styles.servicoPhoto}>
            {servico.imagemUrl ? (
              <Image
                src={servico.imagemUrl}
                alt=""
                fill
                sizes="(max-width: 767px) 100vw, 360px"
                loading="lazy"
                className={styles.servicoPhotoImg}
              />
            ) : (
              <div className={styles.servicoPhotoFallback} aria-hidden>
                <ServicoIconInline
                  iconeSlug={servico.iconeSlug}
                  nome={servico.nome}
                  size={48}
                />
              </div>
            )}
          </div>
          <div className={styles.servicoBody}>
            <h3 className={styles.servicoName}>{servico.nome}</h3>
            {servico.descricao ? (
              <p className={styles.servicoDesc}>{servico.descricao}</p>
            ) : null}
            <span className={styles.servicoPriceBadge}>
              {formatarMoeda(servico.preco)}
            </span>
          </div>
        </button>
      )}
    />
  );
}

function ServicosGrid({
  servicos,
}: {
  servicos: TenantPublicPageProps["servicos"];
}) {
  const [expandidos, setExpandidos] = useState(false);
  const total = servicos.length;
  const temCategorias = servicos.some((s) => Boolean(s.categoria?.trim()));
  const usarCategorias = total >= SERVICOS_COM_CATEGORIA && temCategorias;

  const limite = usarCategorias ? total : SERVICOS_INICIAL;
  const visiveis =
    expandidos || usarCategorias ? servicos : servicos.slice(0, limite);
  const temMais = !usarCategorias && total > SERVICOS_INICIAL && !expandidos;

  if (usarCategorias) {
    const grupos = new Map<string, typeof servicos>();
    for (const s of servicos) {
      const key = s.categoria?.trim() || "Outros";
      const list = grupos.get(key) ?? [];
      list.push(s);
      grupos.set(key, list);
    }

    return (
      <div className={styles.servicosWrap}>
        {[...grupos.entries()].map(([categoria, items]) => (
          <div key={categoria} className={styles.servicoGrupo}>
            <h3 className={styles.servicoGrupoTitle}>{categoria}</h3>
            <div className={styles.servicosGrid}>
              {items.map((servico, index) => (
                <ServicoCard key={servico.id} servico={servico} index={index} />
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <>
      <div className={styles.servicosGrid}>
        {visiveis.map((servico, index) => (
          <ServicoCard key={servico.id} servico={servico} index={index} />
        ))}
      </div>
      {temMais ? (
        <button
          type="button"
          className={styles.verTodos}
          onClick={() => setExpandidos(true)}
        >
          Ver todos os serviços ({total})
        </button>
      ) : null}
    </>
  );
}

export function TemaStudio({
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
  notaResumo,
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
  const heroPhotos = resolveHeroPhotos(fotosHero, fotoCapa);
  const gallery = [
    heroPhotos[0] ?? fotoCapa,
    heroPhotos[1] ?? heroPhotos[0] ?? null,
    profissionais[0]?.foto ?? heroPhotos[2] ?? null,
    profissionais[1]?.foto ?? heroPhotos[0] ?? null,
    profissionais[2]?.foto ?? fotoCapa ?? null,
  ];

  const marqueeWords = buildMarqueeWords(
    servicos,
    fraseManifesto,
    textos.bannerWords,
  );
  const marqueeLoop = [...marqueeWords, ...marqueeWords];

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
  const temContato =
    temEnderecoVisivel ||
    temTelefoneVisivel ||
    Boolean(horarioFuncionamento) ||
    (mostrarRedesSociais && redes.length > 0);

  const mapsUrl = temMapa
    ? `https://www.google.com/maps?q=${latitude},${longitude}`
    : null;

  const resumoNota = mostrarAvaliacoes
    ? (notaResumo ??
      (avaliacoes.length > 0
        ? {
            media:
              avaliacoes.reduce((acc, a) => acc + a.nota, 0) / avaliacoes.length,
            total: avaliacoes.length,
          }
        : null))
    : null;

  const heroTitle =
    fraseManifesto?.trim() || "Estilo que inspira cada visita";
  const heroLead =
    truncate(sobre, 140) ||
    textos.heroLeadFallback;

  const sobreFoto =
    fotoCapa ??
    (heroPhotos.length > 1 ? heroPhotos[1] : heroPhotos[0]) ??
    null;

  const servicosRef = useInView<HTMLElement>();
  const profissionaisRef = useInView<HTMLElement>();
  const sobreRef = useInView<HTMLElement>();
  const avaliacoesRef = useInView<HTMLElement>();
  const produtosRef = useInView<HTMLElement>();
  const planosRef = useInView<HTMLElement>();

  const ano = new Date().getFullYear();

  const produtosVisiveis = produtosExpandidos
    ? produtos
    : produtos.slice(0, PRODUTOS_INICIAL);
  const temMaisProdutos =
    produtos.length > PRODUTOS_INICIAL && !produtosExpandidos;

  const prosCount = profissionais.length;
  const prosCarousel = prosCount >= PROS_CAROUSEL_MIN;

  return (
    <div className={`${inter.className} ${styles.root}`}>
      <StudioHeader nome={nome} logo={logo} loginPath={loginPath} />

      <section className={styles.hero} aria-label="Capa">
        <div className={styles.heroCopy}>
          {resumoNota ? (
            <p className={styles.heroBadge}>
              <span className={styles.heroBadgeStar} aria-hidden>
                ★
              </span>
              {notaFormatter.format(resumoNota.media)} · {resumoNota.total}{" "}
              {resumoNota.total === 1 ? "avaliação" : "avaliações"}
            </p>
          ) : null}
          <h1 className={styles.heroTitle}>{heroTitle}</h1>
          <p className={styles.heroLead}>{heroLead}</p>
          <div className={styles.heroMeta}>
            {horarioFuncionamento ? (
              <span>
                Horário: {horarioFuncionamento.split(",")[0]?.trim()}
              </span>
            ) : null}
            {temEnderecoVisivel && enderecoExibicao ? (
              <span>{truncate(enderecoExibicao, 56)}</span>
            ) : null}
          </div>
          <AgendarCta loginPath={loginPath} className={styles.heroCta}>
            Agendar horário
          </AgendarCta>
        </div>

        <div
          className={styles.heroGallery}
          aria-hidden={!gallery.some(Boolean)}
        >
          <HeroPhotoCircle
            src={gallery[0]}
            className={styles.heroPhotoA}
            alt={`${nome} — foto 1`}
          />
          <HeroPhotoCircle
            src={gallery[1]}
            className={styles.heroPhotoB}
            alt={`${nome} — foto 2`}
          />
          <HeroPhotoCircle
            src={gallery[2]}
            className={styles.heroPhotoC}
            alt={`${nome} — foto 3`}
          />
          <HeroPhotoCircle
            src={gallery[3]}
            className={styles.heroPhotoD}
            alt={`${nome} — foto 4`}
          />
          <HeroPhotoCircle
            src={gallery[4]}
            className={styles.heroPhotoE}
            alt={`${nome} — foto 5`}
          />
        </div>
      </section>

      <div className={styles.marquee} aria-hidden>
        <div className={styles.marqueeTrack}>
          {marqueeLoop.map((word, index) => (
            <span key={`${word}-${index}`} className={styles.marqueeItem}>
              {word}
              <span className={styles.marqueeSep} aria-hidden>
                {" "}
                ·{" "}
              </span>
            </span>
          ))}
        </div>
      </div>

      {mostrarServicos && servicos.length > 0 ? (
        <section
          id="servicos"
          ref={servicosRef.ref}
          className={`${styles.section} ${styles.sectionLight} ${
            servicosRef.visible ? styles.revealVisible : styles.reveal
          }`}
          aria-label="Serviços"
        >
          <div className={styles.sectionInner}>
            <p className={styles.sectionLabel}>Serviços</p>
            <h2 className={styles.sectionTitle}>{textos.servicosHeadline}</h2>
            <ServicosGrid servicos={servicos} />
          </div>
        </section>
      ) : null}

      {mostrarProfissionais && profissionais.length > 0 ? (
        <section
          id="profissionais"
          ref={profissionaisRef.ref}
          className={`${styles.section} ${styles.sectionAlt} ${
            profissionaisRef.visible ? styles.revealVisible : styles.reveal
          }`}
          aria-label="Profissionais"
        >
          <div className={styles.sectionInner}>
            <p className={styles.sectionLabel}>{v.nossosProfissionais}</p>
            <h2 className={styles.sectionTitle}>
              {textoPublico(unidadeNicho, "Os profissionais por trás do seu visual", "Quem cuida do seu pet")}
            </h2>
            {prosCarousel ? (
              <ProfissionaisCarousel profissionais={profissionais} />
            ) : (
              <div
                className={styles.proGrid}
                data-count={Math.min(prosCount, 8)}
              >
                {profissionais.map((profissional, i) => (
                  <ProfissionalHotspot
                    key={profissional.id}
                    profissional={profissional}
                    className={`${styles.proCard} ${styles.revealItem}`}
                    style={{ animationDelay: `${60 + Math.min(i, 5) * 80}ms` }}
                  >
                    <div className={styles.proPhotoWrap}>
                      {profissional.foto ? (
                        <Image
                          src={profissional.foto}
                          alt={profissional.nome}
                          fill
                          sizes="(max-width: 767px) 50vw, 25vw"
                          loading="lazy"
                          className={styles.proPhotoImg}
                        />
                      ) : (
                        <div className={styles.proPhotoPlaceholder}>
                          {profissional.nome.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div className={styles.proOverlay} aria-hidden />
                    </div>
                    <div className={styles.proBody}>
                      <h3 className={styles.proName}>{profissional.nome}</h3>
                      {profissional.especialidade ? (
                        <p className={styles.proSpecialty}>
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

      {sobre.trim() ? (
        <section
          id="sobre"
          ref={sobreRef.ref}
          className={`${styles.section} ${styles.sectionLight} ${
            sobreRef.visible ? styles.revealVisible : styles.reveal
          }`}
          aria-label="Sobre"
        >
          <div className={styles.sectionInner}>
            <div className={styles.sobreGrid}>
              <div>
                <p className={styles.sectionLabel}>Sobre</p>
                <h2 className={styles.sobreTitle}>{nome}</h2>
                <p className={styles.sobreText}>{sobre}</p>
                <div className={styles.missionGrid}>
                  <div className={styles.missionCard}>
                    <div className={styles.missionIcon} aria-hidden>
                      <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                      >
                        <circle cx="12" cy="12" r="8" />
                        <path d="M12 8v4l2.5 2.5" />
                      </svg>
                    </div>
                    <h3 className={styles.missionTitle}>Nossa missão</h3>
                    <p className={styles.missionText}>
                      {textos.missao}
                    </p>
                  </div>
                  <div className={styles.missionCard}>
                    <div className={styles.missionIcon} aria-hidden>
                      <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                      >
                        <path d="M12 3l2.2 6.5H21l-5.4 4 2.1 6.5L12 16.8 6.3 20l2.1-6.5L3 9.5h6.8z" />
                      </svg>
                    </div>
                    <h3 className={styles.missionTitle}>Nossa visão</h3>
                    <p className={styles.missionText}>
                      {textos.visao}
                    </p>
                  </div>
                </div>
              </div>
              <div className={styles.sobrePhoto}>
                {sobreFoto ? (
                  <Image
                    src={sobreFoto}
                    alt={`Studio ${nome}`}
                    fill
                    sizes="(max-width: 899px) 100vw, 50vw"
                    loading="lazy"
                    className={styles.sobrePhotoImg}
                  />
                ) : (
                  <div className={styles.sobrePhotoFallback} aria-hidden />
                )}
              </div>
            </div>
          </div>
        </section>
      ) : null}

      <PortfolioTrabalhosSecao
        itens={portfolioItens}
        mostrarProfissional={profissionais.length > 1}
      />

      {mostrarAvaliacoes && avaliacoes.length > 0 ? (
        <section
          id="avaliacoes"
          ref={avaliacoesRef.ref}
          className={`${styles.section} ${styles.sectionAlt} ${
            avaliacoesRef.visible ? styles.revealVisible : styles.reveal
          }`}
          aria-label="Depoimentos"
        >
          <div className={styles.sectionInner}>
            <p className={styles.sectionLabelCenter}>Depoimentos</p>
            <h2 className={styles.sectionTitleCenter}>
              Quem passou por aqui recomenda
            </h2>
            <DepoimentosCarousel avaliacoes={avaliacoes} />
          </div>
        </section>
      ) : null}

      {produtos.length > 0 ? (
        <section
          id="produtos"
          ref={produtosRef.ref}
          className={`${styles.section} ${styles.sectionLight} ${
            produtosRef.visible ? styles.revealVisible : styles.reveal
          }`}
          aria-label="Produtos"
        >
          <div className={styles.sectionInner}>
            <p className={styles.sectionLabel}>Produtos</p>
            <h2 className={styles.sectionTitle}>Cuidados para o dia a dia</h2>
            <div className={styles.cardGrid}>
              {produtosVisiveis.map((produto, i) => (
                <ProdutoHotspot
                  key={produto.id}
                  produto={produto}
                  className={`${styles.productCard} ${styles.revealItem}`}
                  style={{ animationDelay: `${60 + Math.min(i, 5) * 80}ms` }}
                >
                  <div className={styles.productPhoto}>
                    {produto.foto ? (
                      <Image
                        src={produto.foto}
                        alt={produto.nome}
                        fill
                        sizes="220px"
                        loading="lazy"
                        className={styles.productPhotoImg}
                      />
                    ) : (
                      <div className={styles.productPhotoFallback} aria-hidden />
                    )}
                  </div>
                  <div className={styles.productBody}>
                    <h3 className={styles.productName}>{produto.nome}</h3>
                    <p className={styles.productPrice}>
                      {formatarMoeda(produto.precoAtual)}
                    </p>
                  </div>
                </ProdutoHotspot>
              ))}
            </div>
            {temMaisProdutos ? (
              <button
                type="button"
                className={styles.verTodos}
                onClick={() => setProdutosExpandidos(true)}
              >
                Ver todos os produtos ({produtos.length})
              </button>
            ) : null}
          </div>
        </section>
      ) : null}

      {planos.length > 0 ? (
        <section
          id="planos"
          ref={planosRef.ref}
          className={`${styles.section} ${styles.sectionAlt} ${
            planosRef.visible ? styles.revealVisible : styles.reveal
          }`}
          aria-label="Planos"
        >
          <div className={styles.sectionInner}>
            <p className={styles.sectionLabel}>Planos</p>
            <h2 className={styles.sectionTitle}>Assinaturas do studio</h2>
            <div className={styles.cardGrid}>
              {planos.map((plano, i) => (
                <article
                  key={plano.id}
                  className={`${styles.planoCard} ${styles.revealItem}`}
                  style={{ animationDelay: `${60 + Math.min(i, 5) * 80}ms` }}
                >
                  <div className={styles.planoBody}>
                    <h3 className={styles.planoName}>{plano.nome}</h3>
                    {plano.descricao ? (
                      <p className={styles.planoDesc}>{plano.descricao}</p>
                    ) : null}
                    <p className={styles.planoPrice}>
                      {formatarMoeda(plano.preco)}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <StoreFaqGaleriaSections
        faqs={faqs}
        galeria={galeriaFotos.length ? galeriaFotos : undefined}
      />

      {temContato ? (
        <section className={styles.contato} aria-label="Contato">
          <div className={styles.contatoInner}>
            <p className={styles.contatoBrand}>{nome}</p>
            <p className={styles.contatoTagline}>
              {fraseManifesto?.trim() ||
                "Estilo que inspira — agende e viva a experiência."}
            </p>

            <div className={styles.contatoGrid}>
              {temEnderecoVisivel ? (
                <div>
                  <p className={styles.contatoLabel}>Endereço</p>
                  <p className={styles.contatoText}>{enderecoExibicao}</p>
                  {mapsUrl ? (
                    <p className={styles.contatoLinkWrap}>
                      <a
                        href={mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={styles.contatoLink}
                      >
                        Como chegar →
                      </a>
                    </p>
                  ) : null}
                </div>
              ) : null}

              {horarioFuncionamento || temTelefoneVisivel ? (
                <div>
                  <p className={styles.contatoLabel}>Horários</p>
                  {horarioFuncionamento ? (
                    <p className={styles.contatoText}>{horarioFuncionamento}</p>
                  ) : null}
                  {temTelefoneVisivel && telefone ? (
                    <p className={styles.contatoLinkWrap}>
                      <a href={`tel:${telefone}`} className={styles.contatoLink}>
                        {telefone}
                      </a>
                    </p>
                  ) : null}
                </div>
              ) : null}

              {mostrarRedesSociais && redes.length > 0 ? (
                <div>
                  <p className={styles.contatoLabel}>Nos siga</p>
                  <div className={styles.socialRow}>
                    {redes.map((rede) => {
                      const Icon = SOCIAL_ICONS[rede.tipo];
                      return (
                        <a
                          key={rede.tipo}
                          href={rede.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={styles.socialLink}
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

            <footer className={styles.footer}>
              <span className={styles.footerBrand}>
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
            </footer>
          </div>
        </section>
      ) : (
        <footer className={styles.contatoMinimal}>
          <div className={`${styles.contatoInner} ${styles.footer}`}>
            <span className={styles.footerBrand}>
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
        </footer>
      )}
    </div>
  );
}
