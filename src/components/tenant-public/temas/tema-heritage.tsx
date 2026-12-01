"use client";

import { AgendarCta } from "@/components/store/agendar-cta";
import { FaqAccordion } from "@/components/store/faq-accordion";
import { GaleriaGrid } from "@/components/store/galeria-lightbox";
import { ServicoExpandivel } from "@/components/store/servico-expandivel";
import { useStoreInteractivityOptional } from "@/components/store/store-interactivity";
import { SOCIAL_ICONS } from "@/components/tenant-public/social-icons";
import { ServicoIconInline } from "@/components/tenant-public/servico-icon-inline";
import type { TenantPublicPageProps } from "@/components/tenant-public/types";
import { PortfolioTrabalhosSecao } from "@/components/tenant-public/portfolio-secao";
import { eyebrowPublico, textoPublico, vocabDe } from "@/lib/nicho-vocabulario";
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
  type TouchEvent,
} from "react";
import styles from "./tema-heritage.module.css";

const inter = localFont({
  src: [
    { path: "../../../../public/fonts/inter/400-normal.woff2", weight: "400", style: "normal" },
    { path: "../../../../public/fonts/inter/500-normal.woff2", weight: "500", style: "normal" },
    { path: "../../../../public/fonts/inter/600-normal.woff2", weight: "600", style: "normal" },
  ],
  display: "swap",
});

const dmSerif = localFont({
  src: [
    { path: "../../../../public/fonts/dm-serif-display/400-normal.woff2", weight: "400", style: "normal" },
    { path: "../../../../public/fonts/dm-serif-display/400-italic.woff2", weight: "400", style: "italic" },
  ],
  display: "swap",
});

const SERVICOS_INICIAL = 6;
const SERVICOS_COM_CATEGORIA = 20;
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
    const alreadyInView =
      rect.top < window.innerHeight * 0.92 && rect.bottom > 0;
    if (alreadyInView) {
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

function HeritageHeader({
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
          <span className={`${inter.className} ${styles.headerName}`}>
            {nome}
          </span>
        )}
      </div>
      <Link
        href={loginPath}
        className={`${inter.className} ${styles.headerLogin}`}
      >
        Entrar
      </Link>
    </header>
  );
}

function HeritageHero({
  nome,
  sobre,
  fraseManifesto,
  fotos,
  loginPath,
  eyebrow,
  subtitleFallback,
}: {
  nome: string;
  sobre: string;
  fraseManifesto?: string | null;
  fotos: string[];
  loginPath: string;
  eyebrow: string;
  subtitleFallback: string;
}) {
  const [slide, setSlide] = useState(0);
  const total = Math.max(fotos.length, 1);
  const current = fotos[slide] ?? null;
  const subtitle =
    fraseManifesto?.trim() ||
    truncate(sobre, 72) ||
    subtitleFallback;

  useEffect(() => {
    if (fotos.length < 2) return;
    const id = window.setInterval(() => {
      setSlide((prev) => (prev + 1) % fotos.length);
    }, 6000);
    return () => window.clearInterval(id);
  }, [fotos.length]);

  return (
    <section className={styles.hero} aria-label="Capa">
      <div className={styles.heroSplit}>
        <div className={styles.heroPhoto}>
          {current ? (
            <Image
              key={current}
              src={current}
              alt={`Ambiente ${nome}`}
              fill
              priority
              sizes="(max-width: 899px) 100vw, 60vw"
              className={styles.heroPhotoImg}
            />
          ) : (
            <div className={styles.heroPhotoFallback} aria-hidden />
          )}
          <div className={styles.heroPhotoOverlay} aria-hidden />
          {fotos.length > 0 ? (
            <div className={`${inter.className} ${styles.heroSlideIndicator}`}>
              <span>
                {String(slide + 1).padStart(2, "0")} /{" "}
                {String(total).padStart(2, "0")}
              </span>
              {fotos.length > 1 ? (
                <div className={styles.heroSlideDots}>
                  {fotos.map((foto, index) => (
                    <button
                      key={foto}
                      type="button"
                      aria-label={`Foto ${index + 1}`}
                      className={`${styles.heroSlideDot} ${
                        index === slide ? styles.heroSlideDotActive : ""
                      }`}
                      onClick={() => setSlide(index)}
                    />
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className={styles.heroPanel}>
          <p className={`${inter.className} ${styles.heroLabel}`}>{eyebrow}</p>
          <h1 className={`${dmSerif.className} ${styles.heroName}`}>{nome}</h1>
          <p className={`${dmSerif.className} ${styles.heroSubtitle}`}>
            {subtitle}
          </p>
          {sobre.trim() ? (
            <p className={`${inter.className} ${styles.heroAbout}`}>
              {truncate(sobre, 140)}
            </p>
          ) : null}
          <AgendarCta
            loginPath={loginPath}
            className={`${inter.className} ${styles.heroCta}`}
          >
            Agendar horário
          </AgendarCta>
        </div>
      </div>
    </section>
  );
}

function DepoimentosCarousel({
  avaliacoes,
}: {
  avaliacoes: TenantPublicPageProps["avaliacoes"];
}) {
  const store = useStoreInteractivityOptional();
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
        <span className={`${dmSerif.className} ${styles.depoimentoQuoteMark}`}>
          “
        </span>
        <p className={`${dmSerif.className} ${styles.depoimentoText}`}>
          {atual.comentario}
        </p>
        <p className={`${inter.className} ${styles.depoimentoAuthor}`}>
          {atual.autorNome} · {formatarData(atual.criadaEm)}
        </p>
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

      {store && avaliacoes.length > 1 ? (
        <button
          type="button"
          className={`${inter.className} ${styles.verTodos}`}
          onClick={() => store.openAvaliacoes()}
        >
          Ver todas as avaliações ({avaliacoes.length})
        </button>
      ) : null}
    </div>
  );
}

function ProfissionaisCarousel({
  profissionais,
}: {
  profissionais: TenantPublicPageProps["profissionais"];
}) {
  const store = useStoreInteractivityOptional();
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
          <article
            key={profissional.id}
            className={`${styles.proCard} ${styles.proCarouselCard} ${styles.revealItem}`}
            style={{ animationDelay: `${Math.min(i, 5) * 70}ms` }}
          >
            <button
              type="button"
              className={styles.proCardButton}
              onClick={() => store?.openProfissional(profissional.id)}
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
                    className={`${dmSerif.className} ${styles.proPhotoPlaceholder}`}
                  >
                    {profissional.nome.charAt(0).toUpperCase()}
                  </div>
                )}
              </div>
              <div>
                <h3 className={`${dmSerif.className} ${styles.proName}`}>
                  {profissional.nome}
                </h3>
                {profissional.especialidade ? (
                  <p className={`${inter.className} ${styles.proSpecialty}`}>
                    {profissional.especialidade}
                  </p>
                ) : null}
              </div>
            </button>
          </article>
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

function ServicosMenu({
  servicos,
}: {
  servicos: TenantPublicPageProps["servicos"];
}) {
  const [expandidos, setExpandidos] = useState(false);
  const total = servicos.length;
  const temCategorias = servicos.some((s) => Boolean(s.categoria?.trim()));
  const usarCategorias = total >= SERVICOS_COM_CATEGORIA && temCategorias;

  const limite = usarCategorias ? total : SERVICOS_INICIAL;
  const visiveis = expandidos || usarCategorias ? servicos : servicos.slice(0, limite);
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
      <div className={styles.servicosList}>
        {[...grupos.entries()].map(([categoria, items]) => (
          <div key={categoria} className={styles.servicoGrupo}>
            <h3 className={`${inter.className} ${styles.servicoGrupoTitle}`}>
              {categoria}
            </h3>
            {items.map((servico, index) => (
              <ServicoRow
                key={servico.id}
                servico={servico}
                divider={index > 0 && index % 8 === 0}
              />
            ))}
          </div>
        ))}
      </div>
    );
  }

  return (
    <>
      <div className={styles.servicosList}>
        {visiveis.map((servico, index) => (
          <ServicoRow
            key={servico.id}
            servico={servico}
            divider={index > 0 && index % 8 === 0}
          />
        ))}
      </div>
      {temMais ? (
        <button
          type="button"
          className={`${inter.className} ${styles.verTodos}`}
          onClick={() => setExpandidos(true)}
        >
          Ver todos os serviços ({total})
        </button>
      ) : null}
    </>
  );
}

function ServicoRow({
  servico,
  divider,
}: {
  servico: TenantPublicPageProps["servicos"][number];
  divider?: boolean;
}) {
  return (
    <div
      className={`${styles.servicoRow} ${divider ? styles.servicoRowBlock : ""}`}
    >
      <ServicoExpandivel
        servico={servico}
        trigger={({ open, toggle }) => (
          <button
            type="button"
            onClick={toggle}
            aria-expanded={open}
            className={styles.servicoTrigger}
          >
            <div className={styles.servicoMain}>
              <ServicoIconInline
                iconeSlug={servico.iconeSlug}
                nome={servico.nome}
                size={22}
              />
              <h3 className={`${dmSerif.className} ${styles.servicoName}`}>
                {servico.nome}
              </h3>
              <span className={styles.servicoLeader} aria-hidden />
              <span className={`${inter.className} ${styles.servicoPrice}`}>
                {formatarMoeda(servico.preco)}
              </span>
            </div>
            <div className={`${inter.className} ${styles.servicoMeta}`}>
              <span>{formatarDuracao(servico.duracaoMinutos)}</span>
              {servico.categoria ? <span>{servico.categoria}</span> : null}
              <span aria-hidden>{open ? "−" : "+"}</span>
            </div>
            {!open && servico.descricao ? (
              <p className={`${inter.className} ${styles.servicoDesc}`}>
                {servico.descricao}
              </p>
            ) : null}
          </button>
        )}
      />
    </div>
  );
}

export function TemaHeritage({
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
  mostrarRedesSociais,
  unidadeNicho,
  unidadeSubSegmento,
}: TenantPublicPageProps) {
  const v = vocabDe(unidadeNicho, unidadeSubSegmento);
  const heroEyebrow = eyebrowPublico(
    unidadeNicho,
    unidadeSubSegmento,
    "Barbearia",
  );
  const store = useStoreInteractivityOptional();
  const heroPhotos = resolveHeroPhotos(fotosHero, fotoCapa);
  const anoEst = new Date().getFullYear();
  const sobreFoto =
    fotoCapa ??
    (heroPhotos.length > 1 ? heroPhotos[1] : heroPhotos[0]) ??
    null;
  const galeria =
    galeriaFotos.length > 0
      ? galeriaFotos
      : heroPhotos.length > 0
        ? heroPhotos
        : [];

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

  const servicosRef = useInView<HTMLElement>();
  const profissionaisRef = useInView<HTMLElement>();
  const sobreRef = useInView<HTMLElement>();
  const produtosRef = useInView<HTMLElement>();
  const planosRef = useInView<HTMLElement>();
  const avaliacoesRef = useInView<HTMLElement>();

  const mapsUrl = temMapa
    ? `https://www.google.com/maps?q=${latitude},${longitude}`
    : null;

  const produtosVisiveis = produtosExpandidos
    ? produtos
    : produtos.slice(0, PRODUTOS_INICIAL);
  const temMaisProdutos = produtos.length > PRODUTOS_INICIAL && !produtosExpandidos;

  const prosCount = profissionais.length;
  const prosCarousel = prosCount >= PROS_CAROUSEL_MIN;

  return (
    <div className={`${inter.className} ${styles.root}`}>
      <HeritageHeader nome={nome} logo={logo} loginPath={loginPath} />

      <HeritageHero
        nome={nome}
        sobre={sobre}
        fraseManifesto={fraseManifesto}
        fotos={heroPhotos}
        loginPath={loginPath}
        eyebrow={heroEyebrow}
        subtitleFallback={textosDoSegmento(unidadeNicho).heritageSubtitle}
      />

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
            <h2 className={`${dmSerif.className} ${styles.sectionTitle}`}>
              O que oferecemos
            </h2>
            <div className={styles.sectionRule} aria-hidden />
            <ServicosMenu servicos={servicos} />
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
            <h2 className={`${dmSerif.className} ${styles.sectionTitle}`}>
              {textoPublico(unidadeNicho, "Quem cuida do seu estilo", "Quem cuida do seu pet")}
            </h2>
            <div className={styles.sectionRule} aria-hidden />
            {prosCarousel ? (
              <ProfissionaisCarousel profissionais={profissionais} />
            ) : (
              <div
                className={styles.proGrid}
                data-count={Math.min(prosCount, 8)}
              >
                {profissionais.map((profissional, i) => (
                  <article
                    key={profissional.id}
                    className={`${styles.proCard} ${styles.revealItem}`}
                    style={{ animationDelay: `${Math.min(i, 5) * 70}ms` }}
                  >
                    <button
                      type="button"
                      className={styles.proCardButton}
                      onClick={() => store?.openProfissional(profissional.id)}
                    >
                      <div className={styles.proPhotoWrap}>
                        {profissional.foto ? (
                          <Image
                            src={profissional.foto}
                            alt={profissional.nome}
                            fill
                            sizes="(max-width: 767px) 50vw, 25vw"
                            loading="lazy"
                            className={styles.proPhoto}
                          />
                        ) : (
                          <div
                            className={`${dmSerif.className} ${styles.proPhotoPlaceholder}`}
                          >
                            {profissional.nome.charAt(0).toUpperCase()}
                          </div>
                        )}
                      </div>
                      <div>
                        <h3 className={`${dmSerif.className} ${styles.proName}`}>
                          {profissional.nome}
                        </h3>
                        {profissional.especialidade ? (
                          <p
                            className={`${inter.className} ${styles.proSpecialty}`}
                          >
                            {profissional.especialidade}
                          </p>
                        ) : null}
                      </div>
                    </button>
                  </article>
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
          className={`${styles.section} ${styles.sectionAlt} ${
            sobreRef.visible ? styles.revealVisible : styles.reveal
          }`}
          aria-label="Sobre"
        >
          <div className={styles.sectionInner}>
            <div className={styles.sobreGrid}>
              <span
                className={`${dmSerif.className} ${styles.sobreDecor}`}
                aria-hidden
              >
                EST. {anoEst}
              </span>
              <div className={styles.sobreCopy}>
                <p className={`${inter.className} ${styles.sectionLabel}`}>
                  Sobre nós
                </p>
                <h2 className={`${dmSerif.className} ${styles.sobreTitle}`}>
                  {textoPublico(unidadeNicho, "Tradição com olhar contemporâneo", "Carinho de perto, todo dia")}
                </h2>
                <div className={styles.sectionRule} aria-hidden />
                <p className={`${inter.className} ${styles.sobreText}`}>
                  {sobre}
                </p>
              </div>
              <div className={styles.sobrePhoto}>
                {sobreFoto ? (
                  <Image
                    src={sobreFoto}
                    alt={`Sobre ${nome}`}
                    fill
                    sizes="(max-width: 899px) 100vw, 45vw"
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
            <h2 className={`${dmSerif.className} ${styles.sectionTitle}`}>
              Para levar o cuidado para casa
            </h2>
            <div className={styles.sectionRule} aria-hidden />
            <div className={styles.cardGrid}>
              {produtosVisiveis.map((produto, i) => (
                <article
                  key={produto.id}
                  className={`${styles.productCard} ${styles.revealItem}`}
                  style={{ animationDelay: `${Math.min(i, 5) * 70}ms` }}
                >
                  <button
                    type="button"
                    className={styles.productCardButton}
                    onClick={() => {
                      store?.setWhatsappMensagem(
                        `Olá! Gostaria de comprar ${produto.nome} (${formatarMoeda(produto.precoAtual)}).`,
                      );
                      store?.openProduto(produto.id);
                    }}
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
                        <div
                          className={styles.productPhotoFallback}
                          aria-hidden
                        />
                      )}
                      <span
                        className={`${inter.className} ${styles.productHover}`}
                      >
                        Ver detalhes
                      </span>
                    </div>
                    <div className={styles.productBody}>
                      <h3
                        className={`${dmSerif.className} ${styles.productName}`}
                      >
                        {produto.nome}
                      </h3>
                      <p
                        className={`${inter.className} ${styles.productPrice}`}
                      >
                        {formatarMoeda(produto.precoAtual)}
                      </p>
                    </div>
                  </button>
                </article>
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

      {planos.length > 0 ? (
        <section
          id="planos"
          ref={planosRef.ref}
          className={`${styles.section} ${styles.sectionDark} ${
            planosRef.visible ? styles.revealVisible : styles.reveal
          }`}
          aria-label="Planos"
        >
          <div className={styles.sectionInner}>
            <p className={`${inter.className} ${styles.sectionLabel}`}>Planos</p>
            <h2 className={`${dmSerif.className} ${styles.sectionTitle}`}>
              Assinaturas
            </h2>
            <div className={styles.sectionRule} aria-hidden />
            <div className={styles.cardGrid}>
              {planos.map((plano, i) => (
                <article
                  key={plano.id}
                  className={`${styles.planoCard} ${styles.revealItem}`}
                  style={{ animationDelay: `${Math.min(i, 5) * 70}ms` }}
                >
                  <div className={styles.planoBody}>
                    <h3 className={`${dmSerif.className} ${styles.planoName}`}>
                      {plano.nome}
                    </h3>
                    {plano.descricao ? (
                      <p className={`${inter.className} ${styles.planoDesc}`}>
                        {plano.descricao}
                      </p>
                    ) : null}
                    <p className={`${inter.className} ${styles.planoPrice}`}>
                      {formatarMoeda(plano.preco)}
                    </p>
                  </div>
                </article>
              ))}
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
            <p
              className={`${inter.className} ${styles.sectionLabel}`}
              style={{ textAlign: "center" }}
            >
              Depoimentos
            </p>
            <h2
              className={`${dmSerif.className} ${styles.sectionTitle}`}
              style={{ textAlign: "center" }}
            >
              O que dizem nossos clientes
            </h2>
            <div
              className={styles.sectionRule}
              style={{ marginLeft: "auto", marginRight: "auto" }}
              aria-hidden
            />
            <DepoimentosCarousel avaliacoes={avaliacoes} />
          </div>
        </section>
      ) : null}

      {store && galeria.length > 0 ? (
        <section
          id="galeria"
          className={`${styles.section} ${styles.sectionLight}`}
          aria-label="Galeria"
        >
          <div className={styles.sectionInner}>
            <p className={`${inter.className} ${styles.sectionLabel}`}>
              Galeria
            </p>
            <h2 className={`${dmSerif.className} ${styles.sectionTitle}`}>
              Nosso trabalho
            </h2>
            <div className={styles.sectionRule} aria-hidden />
            <GaleriaGrid fotos={galeria} />
          </div>
        </section>
      ) : null}

      {faqs.length > 0 ? (
        <section
          id="faq"
          className={`${styles.section} ${styles.sectionAlt}`}
          aria-label="Perguntas frequentes"
        >
          <div className={styles.sectionInner}>
            <p className={`${inter.className} ${styles.sectionLabel}`}>FAQ</p>
            <h2 className={`${dmSerif.className} ${styles.sectionTitle}`}>
              Perguntas frequentes
            </h2>
            <div className={styles.sectionRule} aria-hidden />
            <FaqAccordion items={faqs} />
          </div>
        </section>
      ) : null}

      {temContato ? (
        <section className={styles.contato} aria-label="Contato">
          <div className={styles.contatoInner}>
            <div className={styles.contatoLogoWrap}>
              {logo ? (
                <Image
                  src={logo}
                  alt=""
                  width={180}
                  height={48}
                  className={styles.contatoLogo}
                />
              ) : null}
              <p className={`${dmSerif.className} ${styles.contatoBrand}`}>
                {nome}
              </p>
            </div>

            <div className={styles.contatoGrid}>
              {temEnderecoVisivel ? (
                <div>
                  <p className={`${inter.className} ${styles.contatoColTitle}`}>
                    Endereço
                  </p>
                  <p className={`${inter.className} ${styles.contatoColText}`}>
                    {enderecoExibicao}
                  </p>
                  {mapsUrl ? (
                    <p className={styles.contatoLinkWrap}>
                      <a
                        href={mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`${inter.className} ${styles.contatoLink}`}
                      >
                        Como chegar →
                      </a>
                    </p>
                  ) : null}
                </div>
              ) : null}

              {horarioFuncionamento || temTelefoneVisivel ? (
                <div>
                  <p className={`${inter.className} ${styles.contatoColTitle}`}>
                    Horários
                  </p>
                  {horarioFuncionamento ? (
                    <p className={`${inter.className} ${styles.contatoColText}`}>
                      {horarioFuncionamento}
                    </p>
                  ) : null}
                  {temTelefoneVisivel && telefone ? (
                    <p
                      className={`${inter.className} ${styles.contatoColText} ${styles.contatoLinkWrap}`}
                    >
                      <a
                        href={`tel:${telefone}`}
                        className={styles.contatoLink}
                      >
                        {telefone}
                      </a>
                    </p>
                  ) : null}
                </div>
              ) : null}

              {mostrarRedesSociais && redes.length > 0 ? (
                <div>
                  <p className={`${inter.className} ${styles.contatoColTitle}`}>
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
              className={`${inter.className} ${styles.heroCta}`}
            >
              Agendar horário
            </AgendarCta>

            <footer className={`${inter.className} ${styles.footer}`}>
              <span className={styles.footerBrand}>
                © {anoEst} {nome}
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
          <div
            className={`${inter.className} ${styles.contatoInner} ${styles.footer}`}
          >
            <span className={styles.footerBrand}>
              © {anoEst} {nome}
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
