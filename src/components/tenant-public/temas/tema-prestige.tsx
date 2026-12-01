"use client";

import { AgendarCta } from "@/components/store/agendar-cta";
import { ServicoExpandivel } from "@/components/store/servico-expandivel";
import {
  ProdutoHotspot,
  ProfissionalHotspot,
  StoreFaqGaleriaSections,
} from "@/components/store/store-hotspots";
import { SOCIAL_ICONS } from "@/components/tenant-public/social-icons";
import type {
  ServicoPublico,
  TenantPublicPageProps,
} from "@/components/tenant-public/types";
import { PortfolioTrabalhosSecao } from "@/components/tenant-public/portfolio-secao";
import { ServicoIconInline } from "@/components/tenant-public/servico-icon-inline";
import { GaleriaGrid } from "@/components/store/galeria-lightbox";
import { textoPublico, vocabDe } from "@/lib/nicho-vocabulario";
import { textosDoSegmento } from "@/lib/segmento-textos";
import { formatarData, formatarDuracao, formatarMoeda } from "@/lib/format";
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
  type SVGProps,
  type TouchEvent,
} from "react";
import styles from "./tema-prestige.module.css";

const inter = localFont({
  src: [
    { path: "../../../../public/fonts/inter/400-normal.woff2", weight: "400", style: "normal" },
    { path: "../../../../public/fonts/inter/500-normal.woff2", weight: "500", style: "normal" },
  ],
  display: "swap",
});

const playfair = localFont({
  src: [
    { path: "../../../../public/fonts/playfair-display/400-normal.woff2", weight: "400", style: "normal" },
    { path: "../../../../public/fonts/playfair-display/400-italic.woff2", weight: "400", style: "italic" },
  ],
  display: "swap",
});

const SERVICOS_INICIAL = 6;
const PRODUTOS_INICIAL = 8;
const PROS_CAROUSEL_MIN = 9;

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

function IconTeam(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden {...props}>
      <circle cx="9" cy="8" r="3" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <circle cx="17" cy="9" r="2.5" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M14 20c.3-2.2 1.8-4 4-4"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function IconHeart(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden {...props}>
      <path
        d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2 4 4 0 0 1 7 2c0 5.5-7 10-7 10z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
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
        <span className={`${playfair.className} ${styles.depoimentoQuoteMark}`}>
          “
        </span>
        <p className={styles.depoimentoText}>{atual.comentario}</p>
        <p className={`${inter.className} ${styles.depoimentoAuthor}`}>
          {atual.autorNome} · {formatarData(atual.criadaEm)}
        </p>
        <p
          className={styles.depoimentoStars}
          aria-label={`${atual.nota} de 5 estrelas`}
        >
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
        {profissionais.map((profissional) => (
          <ProfissionalHotspot
            key={profissional.id}
            profissional={profissional}
            className={`${styles.proCard} ${styles.proCarouselCard}`}
          >
            <div className={styles.proPhotoWrap}>
              {profissional.foto ? (
                <Image
                  src={profissional.foto}
                  alt={profissional.nome}
                  fill
                  sizes="280px"
                  loading="lazy"
                  className={styles.proPhoto}
                />
              ) : (
                <div
                  className={`${playfair.className} ${styles.proPhotoPlaceholder}`}
                >
                  {profissional.nome.charAt(0).toUpperCase()}
                </div>
              )}
            </div>
            <div className={styles.proBody}>
              <h3 className={`${playfair.className} ${styles.proName}`}>
                {profissional.nome}
              </h3>
              {profissional.especialidade ? (
                <p className={styles.proRole}>{profissional.especialidade}</p>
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

function ServicosSection({
  servicos,
}: {
  servicos: TenantPublicPageProps["servicos"];
}) {
  const [page, setPage] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const total = servicos.length;
  const totalPages = Math.ceil(total / SERVICOS_INICIAL);

  const visiveis = expanded
    ? servicos
    : servicos.slice(
        page * SERVICOS_INICIAL,
        page * SERVICOS_INICIAL + SERVICOS_INICIAL,
      );

  const temPaginacao = !expanded && total > SERVICOS_INICIAL;
  const temVerTodos = !expanded && total > SERVICOS_INICIAL;

  return (
    <>
      <div className={styles.servicosGrid}>
        {visiveis.map((servico) => {
          return (
            <ServicoExpandivel
              key={servico.id}
              servico={servico}
              className={styles.servicoCard}
              trigger={({ open, toggle }) => (
                <button
                  type="button"
                  onClick={toggle}
                  aria-expanded={open}
                  className={styles.servicoCardTrigger}
                  style={{
                    width: "100%",
                    height: "100%",
                    textAlign: "left",
                    cursor: "pointer",
                    border: "none",
                    background: "transparent",
                    padding: 0,
                    font: "inherit",
                    color: "inherit",
                  }}
                >
                  <ServicoIconInline
                    iconeSlug={servico.iconeSlug}
                    imagemUrl={servico.imagemUrl}
                    nome={servico.nome}
                    size={36}
                    className={styles.servicoIcon}
                  />
                  <h3 className={`${playfair.className} ${styles.servicoName}`}>
                    {servico.nome}
                  </h3>
                  <p className={styles.servicoDesc}>
                    {!open &&
                      (servico.descricao
                        ? truncate(servico.descricao, 100)
                        : "Serviço premium com acabamento impecável.")}
                  </p>
                  <div className={styles.servicoFooter}>
                    <span className={styles.servicoDuration}>
                      {formatarDuracao(servico.duracaoMinutos)}
                    </span>
                    <span className={styles.servicoPrice}>
                      {formatarMoeda(servico.preco)}
                    </span>
                  </div>
                </button>
              )}
            />
          );
        })}
      </div>

      {temPaginacao ? (
        <div className={styles.sectionNav}>
          <button
            type="button"
            className={styles.sectionNavBtn}
            aria-label="Serviços anteriores"
            onClick={() =>
              setPage((prev) => (prev - 1 + totalPages) % totalPages)
            }
          >
            ←
          </button>
          <span className={styles.sectionNavLabel}>
            {page + 1} / {totalPages}
          </span>
          <button
            type="button"
            className={styles.sectionNavBtn}
            aria-label="Próximos serviços"
            onClick={() => setPage((prev) => (prev + 1) % totalPages)}
          >
            →
          </button>
        </div>
      ) : null}

      {temVerTodos ? (
        <button
          type="button"
          className={`${inter.className} ${styles.verTodos}`}
          onClick={() => setExpanded(true)}
        >
          Ver todos os serviços ({total})
        </button>
      ) : null}
    </>
  );
}

export function TemaPrestige({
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
  const heroPhotos = resolveHeroPhotos(fotosHero, fotoCapa);
  const heroPortrait =
    profissionais[0]?.foto ?? fotoCapa ?? heroPhotos[0] ?? null;
  const galleryPhotos = galeriaFotos;
  const sobrePhotoA = fotoCapa ?? heroPhotos[0] ?? null;
  const sobrePhotoB =
    heroPhotos.length > 1 ? heroPhotos[1] : heroPhotos[0] ?? null;
  const ano = new Date().getFullYear();
  const scrolled = useScrollHeader();

  const [produtosExpandidos, setProdutosExpandidos] = useState(false);

  const subtitle =
    fraseManifesto?.trim() ||
    truncate(sobre, 90) ||
    v.fraseManifestoPadrao;

  const videoTarget = sobre.trim() ? "#sobre" : "#servicos";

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
  const temFooterContato =
    temEnderecoVisivel ||
    temTelefoneVisivel ||
    Boolean(horarioFuncionamento) ||
    (mostrarRedesSociais && redes.length > 0);

  const mapsUrl = temMapa
    ? `https://www.google.com/maps?q=${latitude},${longitude}`
    : null;

  const servicosRef = useInView<HTMLElement>();
  const profissionaisRef = useInView<HTMLElement>();
  const galleryRef = useInView<HTMLElement>();
  const depoimentosRef = useInView<HTMLElement>();
  const sobreRef = useInView<HTMLElement>();
  const produtosRef = useInView<HTMLElement>();

  const produtosVisiveis = produtosExpandidos
    ? produtos
    : produtos.slice(0, PRODUTOS_INICIAL);
  const temMaisProdutos =
    produtos.length > PRODUTOS_INICIAL && !produtosExpandidos;

  const prosCarousel = profissionais.length >= PROS_CAROUSEL_MIN;

  return (
    <div className={`${inter.className} ${styles.root}`}>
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
            />
          ) : (
            <span className={`${playfair.className} ${styles.headerName}`}>
              {nome}
            </span>
          )}
        </div>

        <nav className={styles.headerNav} aria-label="Navegação principal">
          {mostrarServicos && servicos.length > 0 ? (
            <a href="#servicos" className={styles.headerNavLink}>
              Serviços
            </a>
          ) : null}
          {mostrarProfissionais && profissionais.length > 0 ? (
            <a href="#profissionais" className={styles.headerNavLink}>
              Equipe
            </a>
          ) : null}
          {galleryPhotos.length > 0 ? (
            <a href="#galeria" className={styles.headerNavLink}>
              Galeria
            </a>
          ) : null}
          {produtos.length > 0 ? (
            <a href="#produtos" className={styles.headerNavLink}>
              Produtos
            </a>
          ) : null}
          {sobre.trim() ? (
            <a href="#sobre" className={styles.headerNavLink}>
              Sobre
            </a>
          ) : null}
        </nav>

        <div className={styles.headerActions}>
          <Link
            href={loginPath}
            className={`${inter.className} ${styles.headerLogin}`}
          >
            Entrar
          </Link>
        </div>
      </header>

      <section className={styles.hero} aria-label="Capa">
        <div className={styles.heroGoldLine} aria-hidden />
        <div className={styles.heroSplit}>
          <div className={styles.heroPortrait}>
            {heroPortrait ? (
              <Image
                src={heroPortrait}
                alt={textoPublico(
                  unidadeNicho,
                  `Barbeiro principal — ${nome}`,
                  `${v.profissional} principal — ${nome}`,
                )}
                fill
                priority
                sizes="(max-width: 899px) 100vw, 60vw"
                className={styles.heroPortraitImg}
              />
            ) : (
              <div className={styles.heroPortraitFallback} aria-hidden />
            )}
            <div className={styles.heroPortraitShade} aria-hidden />
          </div>

          <div className={styles.heroPanel}>
            <p className={styles.heroBadge}>
              <span className={styles.heroBadgeStars} aria-hidden>
                ★★★
              </span>
              Experiência premium
            </p>
            <h1 className={`${playfair.className} ${styles.heroTitle}`}>
              {nome}
            </h1>
            <p className={`${playfair.className} ${styles.heroSubtitle}`}>
              {subtitle}
            </p>
            <div className={styles.heroActions}>
              <AgendarCta
                loginPath={loginPath}
                className={`${inter.className} ${styles.heroCta}`}
              >
                Agendar
              </AgendarCta>
              <a href={videoTarget} className={styles.heroVideoLink}>
                <span className={styles.heroVideoIcon} aria-hidden>
                  ▶
                </span>
                Conhecer
              </a>
            </div>
          </div>
        </div>
      </section>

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
            <p className={`${inter.className} ${styles.sectionLabel}`}>
              Serviços
            </p>
            <h2 className={`${playfair.className} ${styles.sectionTitle}`}>
              {textoPublico(
                unidadeNicho,
                "Feito para cavalheiros",
                "Feito para os melhores pets",
              )}
            </h2>
            <div className={styles.sectionRule} aria-hidden />
            <ServicosSection servicos={servicos} />
          </div>
        </section>
      ) : null}

      {mostrarProfissionais && profissionais.length > 0 ? (
        <section
          id="profissionais"
          ref={profissionaisRef.ref}
          className={`${styles.section} ${styles.sectionDark} ${
            profissionaisRef.visible ? styles.revealVisible : styles.reveal
          }`}
          aria-label="Profissionais"
        >
          <div className={styles.sectionInner}>
            <p className={`${inter.className} ${styles.sectionLabel}`}>
              {v.nossosProfissionais}
            </p>
            <h2 className={`${playfair.className} ${styles.sectionTitle}`}>
              {textoPublico(unidadeNicho, "Os mestres por trás do estilo", "Quem cuida do seu pet")}
            </h2>
            <div className={styles.sectionRule} aria-hidden />
            {prosCarousel ? (
              <ProfissionaisCarousel profissionais={profissionais} />
            ) : (
              <div className={styles.proGrid}>
                {profissionais.map((profissional) => (
                  <ProfissionalHotspot
                    key={profissional.id}
                    profissional={profissional}
                    className={styles.proCard}
                  >
                    <div className={styles.proPhotoWrap}>
                      {profissional.foto ? (
                        <Image
                          src={profissional.foto}
                          alt={profissional.nome}
                          fill
                          sizes="(max-width: 767px) 50vw, 33vw"
                          loading="lazy"
                          className={styles.proPhoto}
                        />
                      ) : (
                        <div
                          className={`${playfair.className} ${styles.proPhotoPlaceholder}`}
                        >
                          {profissional.nome.charAt(0).toUpperCase()}
                        </div>
                      )}
                    </div>
                    <div className={styles.proBody}>
                      <h3 className={`${playfair.className} ${styles.proName}`}>
                        {profissional.nome}
                      </h3>
                      {profissional.especialidade ? (
                        <p className={styles.proRole}>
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

      {galleryPhotos.length > 0 ? (
        <section
          id="galeria"
          ref={galleryRef.ref}
          className={`${styles.section} ${styles.sectionSurface} ${
            galleryRef.visible ? styles.revealVisible : styles.reveal
          }`}
          aria-label="Galeria"
        >
          <div className={styles.sectionInner}>
            <p className={`${inter.className} ${styles.sectionLabel}`}>
              Galeria de fotos
            </p>
            <h2 className={`${playfair.className} ${styles.sectionTitle}`}>
              Nosso trabalho em destaque
            </h2>
            <div className={styles.sectionRule} aria-hidden />
            <GaleriaGrid fotos={galleryPhotos} />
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
            <p className={`${inter.className} ${styles.sectionLabel}`}>
              Produtos
            </p>
            <h2 className={`${playfair.className} ${styles.sectionTitle}`}>
              Para levar o cuidado para casa
            </h2>
            <div className={styles.sectionRule} aria-hidden />
            <div className={styles.produtosGrid}>
              {produtosVisiveis.map((produto) => (
                <ProdutoHotspot
                  key={produto.id}
                  produto={produto}
                  className={styles.produtoCard}
                >
                  <div className={styles.produtoPhoto}>
                    {produto.foto ? (
                      <Image
                        src={produto.foto}
                        alt={produto.nome}
                        fill
                        sizes="220px"
                        loading="lazy"
                        className={styles.produtoPhotoImg}
                      />
                    ) : (
                      <div className={styles.produtoPhotoFallback} aria-hidden />
                    )}
                  </div>
                  <div className={styles.produtoBody}>
                    <h3 className={`${playfair.className} ${styles.produtoName}`}>
                      {produto.nome}
                    </h3>
                    {produto.categoriaNome ? (
                      <p className={styles.produtoCategoria}>
                        {produto.categoriaNome}
                      </p>
                    ) : null}
                    <p className={styles.produtoPrice}>
                      {formatarMoeda(produto.precoAtual)}
                    </p>
                  </div>
                </ProdutoHotspot>
              ))}
            </div>
            {temMaisProdutos ? (
              <button
                type="button"
                className={`${inter.className} ${styles.verTodos}`}
                onClick={() => setProdutosExpandidos(true)}
              >
                Ver todos os produtos ({produtos.length})
              </button>
            ) : null}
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
          ref={depoimentosRef.ref}
          className={`${styles.section} ${styles.sectionDark} ${
            depoimentosRef.visible ? styles.revealVisible : styles.reveal
          }`}
          aria-label="Depoimentos"
        >
          <div className={styles.sectionInner}>
            <p
              className={`${inter.className} ${styles.sectionLabel} ${styles.sectionHeadCenter}`}
            >
              O que nossos clientes dizem
            </p>
            <h2
              className={`${playfair.className} ${styles.sectionTitle} ${styles.sectionHeadCenter}`}
            >
              Depoimentos
            </h2>
            <div
              className={`${styles.sectionRule} ${styles.sectionRuleCenter}`}
              aria-hidden
            />
            <DepoimentosCarousel avaliacoes={avaliacoes} />
          </div>
        </section>
      ) : null}

      {sobre.trim() ? (
        <section
          id="sobre"
          ref={sobreRef.ref}
          className={`${styles.section} ${styles.sectionSurface} ${
            sobreRef.visible ? styles.revealVisible : styles.reveal
          }`}
          aria-label="Sobre"
        >
          <div className={styles.sectionInner}>
            <div className={styles.sobreLayout}>
              <div className={styles.sobreCopy}>
                <p className={`${inter.className} ${styles.sectionLabel}`}>
                  Sobre nós
                </p>
                <h2 className={`${playfair.className} ${styles.sectionTitle}`}>
                  {textosDoSegmento(unidadeNicho).prestigeSobreTitle}
                </h2>
                <div className={styles.sectionRule} aria-hidden />
                <p className={styles.sobreText}>{sobre}</p>

                {profissionais.length > 0 || avaliacoes.length > 0 ? (
                  <div className={styles.sobreStats}>
                    {profissionais.length > 0 ? (
                      <article className={styles.sobreStat}>
                        <IconTeam className={styles.sobreStatIcon} />
                        <div>
                          <p
                            className={`${playfair.className} ${styles.sobreStatValue}`}
                          >
                            {profissionais.length}+
                          </p>
                          <p className={styles.sobreStatLabel}>
                            Equipe experiente
                          </p>
                        </div>
                      </article>
                    ) : null}
                    {avaliacoes.length > 0 ? (
                      <article className={styles.sobreStat}>
                        <IconHeart className={styles.sobreStatIcon} />
                        <div>
                          <p
                            className={`${playfair.className} ${styles.sobreStatValue}`}
                          >
                            {avaliacoes.length}+
                          </p>
                          <p className={styles.sobreStatLabel}>
                            Clientes satisfeitos
                          </p>
                        </div>
                      </article>
                    ) : null}
                  </div>
                ) : null}
              </div>

              <div className={styles.sobrePhotos}>
                <div className={styles.sobrePhoto}>
                  {sobrePhotoA ? (
                    <Image
                      src={sobrePhotoA}
                      alt={`Ambiente ${nome}`}
                      fill
                      sizes="(max-width: 899px) 50vw, 25vw"
                      loading="lazy"
                      className={styles.sobrePhotoImg}
                    />
                  ) : (
                    <div className={styles.sobrePhotoFallback} aria-hidden />
                  )}
                </div>
                <div className={styles.sobrePhoto}>
                  {sobrePhotoB ? (
                    <Image
                      src={sobrePhotoB}
                      alt={`Detalhe ${nome}`}
                      fill
                      sizes="(max-width: 899px) 50vw, 25vw"
                      loading="lazy"
                      className={styles.sobrePhotoImg}
                    />
                  ) : (
                    <div className={styles.sobrePhotoFallback} aria-hidden />
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
      ) : null}

      <StoreFaqGaleriaSections faqs={faqs} galeria={[]} />

      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <div className={styles.footerLogoWrap}>
            {logo ? (
              <Image
                src={logo}
                alt=""
                width={180}
                height={44}
                className={styles.footerLogo}
              />
            ) : null}
            <p className={`${playfair.className} ${styles.footerBrand}`}>
              {nome}
            </p>
          </div>

          {temFooterContato ? (
            <div className={styles.footerGrid}>
              {temEnderecoVisivel ? (
                <div>
                  <p className={`${inter.className} ${styles.footerColTitle}`}>
                    Endereço
                  </p>
                  <p className={styles.footerColText}>{enderecoExibicao}</p>
                  {mapsUrl ? (
                    <p className={styles.footerMapLink}>
                      <a
                        href={mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={styles.footerLink}
                      >
                        Como chegar →
                      </a>
                    </p>
                  ) : null}
                </div>
              ) : null}

              {horarioFuncionamento || temTelefoneVisivel ? (
                <div>
                  <p className={`${inter.className} ${styles.footerColTitle}`}>
                    Contato
                  </p>
                  {horarioFuncionamento ? (
                    <p className={styles.footerColText}>
                      {horarioFuncionamento}
                    </p>
                  ) : null}
                  {temTelefoneVisivel && telefone ? (
                    <p className={styles.footerColText}>
                      <a href={`tel:${telefone}`} className={styles.footerLink}>
                        {telefone}
                      </a>
                    </p>
                  ) : null}
                </div>
              ) : null}

              {mostrarRedesSociais && redes.length > 0 ? (
                <div>
                  <p className={`${inter.className} ${styles.footerColTitle}`}>
                    Nos siga
                  </p>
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
          ) : null}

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

          <div className={`${inter.className} ${styles.footerBottom}`}>
            <span className={styles.footerBottomBrand}>
              © {ano} {nome}
            </span>
            <Link
              href="https://seu-dominio.invalid"
              target="_blank"
              rel="noopener noreferrer"
              className={styles.footerPlataforma}
            >
              Powered by Vellum IA
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
