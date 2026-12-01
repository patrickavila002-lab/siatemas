"use client";

import { AgendarCta } from "@/components/store/agendar-cta";
import { ServicoExpandivel } from "@/components/store/servico-expandivel";
import {
  ProdutoHotspot,
  ProfissionalHotspot,
  StoreFaqGaleriaSections,
} from "@/components/store/store-hotspots";
import { SOCIAL_ICONS } from "@/components/tenant-public/social-icons";
import { eyebrowPublico, textoPublico, vocabDe } from "@/lib/nicho-vocabulario";
import { ServicoIconInline } from "@/components/tenant-public/servico-icon-inline";
import type { TenantPublicPageProps } from "@/components/tenant-public/types";
import { PortfolioTrabalhosSecao } from "@/components/tenant-public/portfolio-secao";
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
import styles from "./tema-portrait.module.css";

const sourceSans = localFont({
  src: [
    { path: "../../../../public/fonts/source-sans-3/400-normal.woff2", weight: "400", style: "normal" },
    { path: "../../../../public/fonts/source-sans-3/600-normal.woff2", weight: "600", style: "normal" },
  ],
  display: "swap",
});

const playfair = localFont({
  src: [
    { path: "../../../../public/fonts/playfair-display/700-normal.woff2", weight: "700", style: "normal" },
  ],
  display: "swap",
});

const HERO_SERVICOS_MAX = 5;
const SERVICOS_INICIAL = 6;
const SERVICOS_COM_CATEGORIA = 20;
const PRODUTOS_INICIAL = 8;
const PROS_CAROUSEL_MIN = 9;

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

function PortraitHeader({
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
          <span className={`${sourceSans.className} ${styles.headerName}`}>
            {nome}
          </span>
        )}
      </div>
      <Link
        href={loginPath}
        className={`${sourceSans.className} ${styles.headerLogin}`}
      >
        Entrar
      </Link>
    </header>
  );
}

function PortraitHero({
  nome,
  portrait,
  servicos,
  loginPath,
  mostrarServicos,
  unidadeNicho,
  unidadeSubSegmento,
}: {
  nome: string;
  portrait: string | null;
  servicos: TenantPublicPageProps["servicos"];
  loginPath: string;
  mostrarServicos: boolean;
  unidadeNicho?: string | null;
  unidadeSubSegmento?: string | null;
}) {
  const heroServicos = servicos.slice(0, HERO_SERVICOS_MAX);
  const heroEyebrow = eyebrowPublico(
    unidadeNicho,
    unidadeSubSegmento,
    "Barbearia tradicional",
  );

  return (
    <section className={styles.hero} aria-label="Capa">
      <div className={styles.heroSplit}>
        <div className={styles.heroPortrait}>
          {portrait ? (
            <Image
              src={portrait}
              alt={`Retrato ${nome}`}
              fill
              priority
              sizes="(max-width: 899px) 100vw, 50vw"
              className={styles.heroPortraitImg}
            />
          ) : (
            <div className={styles.heroPortraitFallback} aria-hidden />
          )}
          <div className={styles.heroPortraitOverlay} aria-hidden />
        </div>

        <div className={styles.heroPanel}>
          <p className={`${sourceSans.className} ${styles.heroEyebrow}`}>
            {heroEyebrow}
          </p>
          <h1 className={`${playfair.className} ${styles.heroTitle}`}>
            {nome}
          </h1>

          {mostrarServicos && servicos.length > 0 ? (
            <div className={styles.heroServices}>
              {heroServicos.map((servico) => (
                <ServicoExpandivel
                  key={servico.id}
                  servico={servico}
                  className={styles.heroServiceRow}
                  trigger={({ open, toggle }) => (
                    <button
                      type="button"
                      onClick={toggle}
                      aria-expanded={open}
                      className={styles.heroServiceRowTrigger}
                      style={{
                        display: "flex",
                        width: "100%",
                        alignItems: "baseline",
                        justifyContent: "space-between",
                        gap: "0.75rem",
                        cursor: "pointer",
                        border: "none",
                        background: "transparent",
                        padding: 0,
                        font: "inherit",
                        color: "inherit",
                        textAlign: "left",
                      }}
                    >
                      <p
                        className={`${sourceSans.className} ${styles.heroServiceName}`}
                      >
                        {servico.nome}
                      </p>
                      <span
                        className={`${sourceSans.className} ${styles.heroServicePrice}`}
                      >
                        {formatarMoeda(servico.preco)}
                      </span>
                    </button>
                  )}
                />
              ))}
              <div className={styles.heroCtaRow}>
                <AgendarCta
                  loginPath={loginPath}
                  className={`${sourceSans.className} ${styles.heroCta}`}
                >
                  Agendar →
                </AgendarCta>
              </div>
            </div>
          ) : (
            <div className={styles.heroCtaRow}>
              <AgendarCta
                loginPath={loginPath}
                className={`${sourceSans.className} ${styles.heroCta}`}
              >
                Agendar →
              </AgendarCta>
            </div>
          )}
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
        <span
          className={`${playfair.className} ${styles.depoimentoQuoteMark}`}
          aria-hidden
        >
          “
        </span>
        <p className={`${playfair.className} ${styles.depoimentoText}`}>
          {atual.comentario}
        </p>
        <p className={`${sourceSans.className} ${styles.depoimentoAuthor}`}>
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
                <p className={`${sourceSans.className} ${styles.proSpecialty}`}>
                  {profissional.especialidade}
                </p>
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

function ServicoListRow({
  servico,
}: {
  servico: TenantPublicPageProps["servicos"][number];
}) {
  return (
    <ServicoExpandivel
      servico={servico}
      className={styles.servicoListRow}
      trigger={({ open, toggle }) => (
        <button
          type="button"
          onClick={toggle}
          aria-expanded={open}
          className={styles.servicoListRowTrigger}
          style={{
            width: "100%",
            textAlign: "left",
            cursor: "pointer",
            border: "none",
            background: "transparent",
            padding: 0,
            font: "inherit",
            color: "inherit",
          }}
        >
          <div className={styles.servicoListMain}>
            <ServicoIconInline
              iconeSlug={servico.iconeSlug}
              nome={servico.nome}
              size={22}
            />
            <h3 className={`${playfair.className} ${styles.servicoListName}`}>
              {servico.nome}
            </h3>
            <span className={styles.servicoListLeader} aria-hidden />
            <span className={`${sourceSans.className} ${styles.servicoListPrice}`}>
              {formatarMoeda(servico.preco)}
            </span>
          </div>
          <p className={`${sourceSans.className} ${styles.servicoListMeta}`}>
            {formatarDuracao(servico.duracaoMinutos)}
            {servico.categoria ? ` · ${servico.categoria}` : ""}
          </p>
          {!open && servico.descricao ? (
            <p className={`${sourceSans.className} ${styles.servicoListDesc}`}>
              {servico.descricao}
            </p>
          ) : null}
        </button>
      )}
    />
  );
}

function ServicoZigZag({
  servico,
  reverse,
}: {
  servico: TenantPublicPageProps["servicos"][number];
  reverse: boolean;
}) {
  return (
    <ServicoExpandivel
      servico={servico}
      trigger={({ open, toggle }) => (
        <button
          type="button"
          onClick={toggle}
          aria-expanded={open}
          className={`${styles.servicoDetail} ${
            reverse ? styles.servicoDetailReverse : ""
          }`}
          style={{
            width: "100%",
            textAlign: "left",
            cursor: "pointer",
            border: "none",
            background: "transparent",
            padding: 0,
            font: "inherit",
            color: "inherit",
          }}
        >
          <div className={styles.servicoDetailPhoto}>
            <Image
              src={servico.imagemUrl!}
              alt={servico.nome}
              fill
              sizes="(max-width: 767px) 100vw, 45vw"
              loading="lazy"
              className={styles.servicoDetailImg}
            />
          </div>
          <div className={styles.servicoDetailCopy}>
            <h3 className={`${playfair.className} ${styles.servicoDetailName}`}>
              {servico.nome}
            </h3>
            <p className={`${sourceSans.className} ${styles.servicoDetailMeta}`}>
              {formatarDuracao(servico.duracaoMinutos)}
              {servico.categoria ? ` · ${servico.categoria}` : ""}
            </p>
            {!open && servico.descricao ? (
              <p className={`${sourceSans.className} ${styles.servicoDetailDesc}`}>
                {servico.descricao}
              </p>
            ) : null}
            <p className={`${sourceSans.className} ${styles.servicoDetailPrice}`}>
              {formatarMoeda(servico.preco)}
            </p>
          </div>
        </button>
      )}
    />
  );
}

function ServicosPortrait({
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
      <div className={styles.servicosGrupos}>
        {[...grupos.entries()].map(([categoria, items]) => (
          <div key={categoria} className={styles.servicoGrupo}>
            <h3 className={`${playfair.className} ${styles.servicoGrupoTitle}`}>
              {categoria}
            </h3>
            <div className={styles.servicosList}>
              {items.map((servico) => (
                <ServicoListRow key={servico.id} servico={servico} />
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  }

  let zigZagIndex = 0;

  return (
    <>
      {visiveis.map((servico) => {
        if (servico.imagemUrl) {
          const reverse = zigZagIndex % 2 === 1;
          zigZagIndex += 1;
          return (
            <ServicoZigZag
              key={servico.id}
              servico={servico}
              reverse={reverse}
            />
          );
        }
        return <ServicoListRow key={servico.id} servico={servico} />;
      })}
      {temMais ? (
        <button
          type="button"
          className={`${sourceSans.className} ${styles.verTodos}`}
          onClick={() => setExpandidos(true)}
        >
          Ver todos os serviços ({total})
        </button>
      ) : null}
    </>
  );
}

export function TemaPortrait({
  nome,
  sobre,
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
  const heroPhotos = resolveHeroPhotos(fotosHero, fotoCapa);
  const anoEst = new Date().getFullYear();
  const portraitPhoto =
    profissionais[0]?.foto ?? fotoCapa ?? heroPhotos[0] ?? null;
  const sobreFoto =
    fotoCapa ??
    (heroPhotos.length > 1 ? heroPhotos[1] : heroPhotos[0]) ??
    null;
  const footerPhoto = heroPhotos[0] ?? fotoCapa ?? null;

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
  const temMaisProdutos =
    produtos.length > PRODUTOS_INICIAL && !produtosExpandidos;

  const prosCount = profissionais.length;
  const prosCarousel = prosCount >= PROS_CAROUSEL_MIN;

  return (
    <div className={`${sourceSans.className} ${styles.root}`}>
      <PortraitHeader nome={nome} logo={logo} loginPath={loginPath} />

      <PortraitHero
        nome={nome}
        portrait={portraitPhoto}
        servicos={servicos}
        loginPath={loginPath}
        mostrarServicos={mostrarServicos}
        unidadeNicho={unidadeNicho}
        unidadeSubSegmento={unidadeSubSegmento}
      />

      {mostrarServicos && servicos.length > 0 ? (
        <section
          id="servicos"
          ref={servicosRef.ref}
          className={`${styles.section} ${styles.sectionLight} ${
            servicosRef.visible ? styles.revealVisible : styles.reveal
          }`}
          aria-label="Detalhes dos serviços"
        >
          <div className={styles.sectionInner}>
            <p className={`${sourceSans.className} ${styles.sectionLabel}`}>
              Serviços
            </p>
            <h2 className={`${playfair.className} ${styles.sectionTitle}`}>
              {textoPublico(unidadeNicho, "Experiências pensadas para você", "Pensado para o seu pet")}
            </h2>
            <ServicosPortrait servicos={servicos} />
          </div>
        </section>
      ) : null}

      {mostrarProfissionais && profissionais.length > 0 ? (
        <section
          id="profissionais"
          ref={profissionaisRef.ref}
          className={`${styles.section} ${styles.sectionSurface} ${
            profissionaisRef.visible ? styles.revealVisible : styles.reveal
          }`}
          aria-label={vocabDe(unidadeNicho, unidadeSubSegmento).nossosProfissionais}
        >
          <div className={styles.sectionInner}>
            <p className={`${sourceSans.className} ${styles.sectionLabel}`}>
              {vocabDe(unidadeNicho, unidadeSubSegmento).nossosProfissionais}
            </p>
            <h2 className={`${playfair.className} ${styles.sectionTitle}`}>
              {textoPublico(unidadeNicho, "Os rostos por trás do estilo", "Quem cuida do seu pet")}
            </h2>
            {prosCarousel ? (
              <ProfissionaisCarousel profissionais={profissionais} />
            ) : (
              <div
                className={styles.proGrid}
                data-count={Math.min(prosCount, 8)}
              >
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
                          sizes="(max-width: 767px) 50vw, 25vw"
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
                        <p
                          className={`${sourceSans.className} ${styles.proSpecialty}`}
                        >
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
              <span
                className={`${playfair.className} ${styles.sobreDecor}`}
                aria-hidden
              >
                EST. {anoEst}
              </span>
              <div className={styles.sobreCopy}>
                <p className={`${sourceSans.className} ${styles.sectionLabel}`}>
                  Sobre nós
                </p>
                <h2 className={`${playfair.className} ${styles.sobreTitle}`}>
                  Feito para confiar
                </h2>
                <p className={`${sourceSans.className} ${styles.sobreText}`}>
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

      <PortfolioTrabalhosSecao
        itens={portfolioItens}
        mostrarProfissional={profissionais.length > 1}
      />

      {mostrarAvaliacoes && avaliacoes.length > 0 ? (
        <section
          id="avaliacoes"
          ref={avaliacoesRef.ref}
          className={`${styles.section} ${styles.depoimentoSection} ${
            avaliacoesRef.visible ? styles.revealVisible : styles.reveal
          }`}
          aria-label="Depoimentos"
        >
          <div className={styles.sectionInner}>
            <p
              className={`${sourceSans.className} ${styles.sectionLabel} ${styles.sectionLabelCenter}`}
            >
              Depoimentos
            </p>
            <h2
              className={`${playfair.className} ${styles.sectionTitle} ${styles.sectionTitleCenter}`}
            >
              O que dizem nossos clientes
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
            <p className={`${sourceSans.className} ${styles.sectionLabel}`}>
              Produtos
            </p>
            <h2 className={`${playfair.className} ${styles.sectionTitle}`}>
              Para levar o cuidado para casa
            </h2>
            <div className={styles.cardGrid}>
              {produtosVisiveis.map((produto) => (
                <ProdutoHotspot
                  key={produto.id}
                  produto={produto}
                  className={styles.productCard}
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
                    ) : null}
                  </div>
                  <div className={styles.productBody}>
                    <h3
                      className={`${playfair.className} ${styles.productName}`}
                    >
                      {produto.nome}
                    </h3>
                    <p
                      className={`${sourceSans.className} ${styles.productPrice}`}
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
                className={`${sourceSans.className} ${styles.verTodos}`}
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
            <p className={`${sourceSans.className} ${styles.sectionLabel}`}>
              Planos
            </p>
            <h2 className={`${playfair.className} ${styles.sectionTitle}`}>
              Assinaturas
            </h2>
            <div className={styles.cardGrid}>
              {planos.map((plano) => (
                <article key={plano.id} className={styles.planoCard}>
                  <div className={styles.planoBody}>
                    <h3 className={`${playfair.className} ${styles.planoName}`}>
                      {plano.nome}
                    </h3>
                    {plano.descricao ? (
                      <p className={`${sourceSans.className} ${styles.planoDesc}`}>
                        {plano.descricao}
                      </p>
                    ) : null}
                    <p className={`${sourceSans.className} ${styles.planoPrice}`}>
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

      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <div className={styles.footerSplit}>
            <div>
              <p className={`${playfair.className} ${styles.footerBrand}`}>
                {nome}
              </p>
              {temContato ? (
                <div className={styles.footerInfoGrid}>
                  {temEnderecoVisivel ? (
                    <div>
                      <p
                        className={`${sourceSans.className} ${styles.footerColTitle}`}
                      >
                        Endereço
                      </p>
                      <p
                        className={`${sourceSans.className} ${styles.footerColText}`}
                      >
                        {enderecoExibicao}
                      </p>
                      {mapsUrl ? (
                        <p className={styles.footerLinkWrap}>
                          <a
                            href={mapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`${sourceSans.className} ${styles.footerLink}`}
                          >
                            Como chegar →
                          </a>
                        </p>
                      ) : null}
                    </div>
                  ) : null}

                  {horarioFuncionamento || temTelefoneVisivel ? (
                    <div>
                      <p
                        className={`${sourceSans.className} ${styles.footerColTitle}`}
                      >
                        Contato
                      </p>
                      {horarioFuncionamento ? (
                        <p
                          className={`${sourceSans.className} ${styles.footerColText}`}
                        >
                          {horarioFuncionamento}
                        </p>
                      ) : null}
                      {temTelefoneVisivel && telefone ? (
                        <p
                          className={`${sourceSans.className} ${styles.footerColText} ${
                            horarioFuncionamento ? styles.footerTextSpaced : ""
                          }`}
                        >
                          <a href={`tel:${telefone}`} className={styles.footerLink}>
                            {telefone}
                          </a>
                        </p>
                      ) : null}
                    </div>
                  ) : null}

                  {mostrarRedesSociais && redes.length > 0 ? (
                    <div>
                      <p
                        className={`${sourceSans.className} ${styles.footerColTitle}`}
                      >
                        Redes sociais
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
            </div>

            <div>
              {temMapa && latitude !== null && longitude !== null ? (
                <div className={styles.mapWrap}>
                  <LeafletMapLazy
                    latitude={latitude}
                    longitude={longitude}
                    readOnly
                    className="h-full w-full border-0"
                  />
                </div>
              ) : footerPhoto ? (
                <div className={styles.footerPhoto}>
                  <Image
                    src={footerPhoto}
                    alt={`Ambiente ${nome}`}
                    fill
                    sizes="(max-width: 899px) 100vw, 45vw"
                    loading="lazy"
                    className={styles.footerPhotoImg}
                  />
                </div>
              ) : null}
            </div>
          </div>

          <div className={`${sourceSans.className} ${styles.footerBottom}`}>
            <span className={styles.footerBottomBrand}>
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
        </div>
      </footer>
    </div>
  );
}
