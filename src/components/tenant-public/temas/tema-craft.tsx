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
import { textosDoSegmento } from "@/lib/segmento-textos";
import { formatarData, formatarDuracao, formatarMoeda } from "@/lib/format";
import { textoPublico } from "@/lib/nicho-vocabulario";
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
import styles from "./tema-craft.module.css";

const inter = localFont({
  src: [
    { path: "../../../../public/fonts/inter/400-normal.woff2", weight: "400", style: "normal" },
    { path: "../../../../public/fonts/inter/500-normal.woff2", weight: "500", style: "normal" },
  ],
  display: "swap",
});

const oswald = localFont({
  src: [
    { path: "../../../../public/fonts/oswald/400-normal.woff2", weight: "400", style: "normal" },
    { path: "../../../../public/fonts/oswald/500-normal.woff2", weight: "500", style: "normal" },
    { path: "../../../../public/fonts/oswald/700-normal.woff2", weight: "700", style: "normal" },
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
        <p className={styles.depoimentoText}>“{atual.comentario}”</p>
        <p className={`${oswald.className} ${styles.depoimentoAuthor}`}>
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
  loginPath,
}: {
  profissionais: TenantPublicPageProps["profissionais"];
  loginPath: string;
}) {
  const trackRef = useRef<HTMLDivElement>(null);

  const scrollByCard = (dir: -1 | 1) => {
    const track = trackRef.current;
    if (!track) return;
    const card = track.querySelector<HTMLElement>(`.${styles.proCarouselCard}`);
    const amount = card ? card.offsetWidth + 2 : 300;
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
            className={`${styles.proCarouselCard} ${styles.revealItem}`}
          >
            <div className={styles.proPhotoWrap}>
              {profissional.foto ? (
                <Image
                  src={profissional.foto}
                  alt={profissional.nome}
                  fill
                  sizes="300px"
                  loading="lazy"
                  className={styles.proPhoto}
                />
              ) : (
                <div
                  className={`${oswald.className} ${styles.proPhotoPlaceholder}`}
                >
                  {profissional.nome.charAt(0).toUpperCase()}
                </div>
              )}
            </div>
            <div className={styles.proInfo}>
              <h3 className={`${oswald.className} ${styles.proName}`}>
                {profissional.nome}
              </h3>
              {profissional.especialidade ? (
                <p className={styles.proSpecialty}>
                  {profissional.especialidade}
                </p>
              ) : null}
              <AgendarCta
                loginPath={loginPath}
                className={`${oswald.className} ${styles.proBook}`}
                prefill={{
                  profissionalId: profissional.id,
                  pularProfissional: true,
                }}
              >
                Agendar
              </AgendarCta>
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

function MasterCard({
  profissional,
  loginPath,
  large,
}: {
  profissional: TenantPublicPageProps["profissionais"][number];
  loginPath: string;
  large?: boolean;
}) {
  return (
    <ProfissionalHotspot
      profissional={profissional}
      className={`${styles.masterCard} ${large ? styles.masterCardLarge : ""}`}
    >
      {profissional.foto ? (
        <Image
          src={profissional.foto}
          alt={profissional.nome}
          fill
          sizes={large ? "60vw" : "30vw"}
          loading="lazy"
          className={styles.masterPhoto}
        />
      ) : (
        <div
          className={`${oswald.className} ${styles.masterPlaceholder}`}
        >
          {profissional.nome.charAt(0).toUpperCase()}
        </div>
      )}
      <div className={styles.masterOverlay}>
        <h3 className={`${oswald.className} ${styles.masterName}`}>
          {profissional.nome}
        </h3>
        {profissional.especialidade ? (
          <p className={styles.masterRole}>{profissional.especialidade}</p>
        ) : null}
        <AgendarCta
          loginPath={loginPath}
          className={`${oswald.className} ${styles.masterBook}`}
          prefill={{
            profissionalId: profissional.id,
            pularProfissional: true,
          }}
        >
          Agendar
        </AgendarCta>
      </div>
    </ProfissionalHotspot>
  );
}

function ServicoRow({
  servico,
}: {
  servico: TenantPublicPageProps["servicos"][number];
}) {
  return (
    <ServicoExpandivel
      servico={servico}
      trigger={({ open, toggle }) => (
        <button
          type="button"
          onClick={toggle}
          aria-expanded={open}
          className={styles.servicoRow}
          style={{
            width: "100%",
            textAlign: "inherit",
            cursor: "pointer",
            border: "none",
            background: "transparent",
            padding: 0,
            font: "inherit",
            color: "inherit",
          }}
        >
          <span className={styles.servicoIdent}>
            <ServicoIconInline
              iconeSlug={servico.iconeSlug}
              nome={servico.nome}
              size={20}
            />
            <span className={`${oswald.className} ${styles.servicoName}`}>
              {servico.nome}
            </span>
          </span>
          <span className={styles.servicoLeader} aria-hidden />
          <span className={styles.servicoDuracao}>
            {formatarDuracao(servico.duracaoMinutos)}
          </span>
          <span className={styles.servicoLeaderMid} aria-hidden />
          <span className={`${oswald.className} ${styles.servicoPrice}`}>
            {formatarMoeda(servico.preco)}
          </span>
        </button>
      )}
    />
  );
}

function ServicosTable({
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
      <div className={styles.servicosTable}>
        <div className={styles.servicoHeader} aria-hidden>
          <span>Serviço</span>
          <span className={styles.servicoHeaderLeader} />
          <span>Duração</span>
          <span className={styles.servicoHeaderLeaderMid} />
          <span>Valor</span>
        </div>
        {[...grupos.entries()].map(([categoria, items]) => (
          <div key={categoria} className={styles.servicoGrupo}>
            <h3 className={`${oswald.className} ${styles.servicoGrupoTitle}`}>
              {categoria}
            </h3>
            {items.map((servico) => (
              <ServicoRow key={servico.id} servico={servico} />
            ))}
          </div>
        ))}
      </div>
    );
  }

  return (
    <>
      <div className={styles.servicosTable}>
        <div className={styles.servicoHeader} aria-hidden>
          <span>Serviço</span>
          <span className={styles.servicoHeaderLeader} />
          <span>Duração</span>
          <span className={styles.servicoHeaderLeaderMid} />
          <span>Valor</span>
        </div>
        {visiveis.map((servico) => (
          <ServicoRow key={servico.id} servico={servico} />
        ))}
      </div>
      {temMais ? (
        <button
          type="button"
          className={`${oswald.className} ${styles.verTodos}`}
          onClick={() => setExpandidos(true)}
        >
          Ver todos os serviços ({total})
        </button>
      ) : null}
    </>
  );
}

export function TemaCraft({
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
}: TenantPublicPageProps) {
  const textos = textosDoSegmento(unidadeNicho);
  const heroPhotos = resolveHeroPhotos(fotosHero, fotoCapa);
  const heroImage = heroPhotos[0] ?? fotoCapa;
  const servicosFoto =
    fotoCapa ??
    (heroPhotos.length > 1 ? heroPhotos[1] : heroPhotos[0]) ??
    null;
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
  const temFooter =
    temEnderecoVisivel ||
    temTelefoneVisivel ||
    Boolean(horarioFuncionamento) ||
    (mostrarRedesSociais && redes.length > 0);

  const mapsUrl = temMapa
    ? `https://www.google.com/maps?q=${latitude},${longitude}`
    : null;

  const scrolled = useScrollHeader();
  const servicosRef = useInView<HTMLElement>();
  const mastersRef = useInView<HTMLElement>();
  const produtosRef = useInView<HTMLElement>();
  const planosRef = useInView<HTMLElement>();
  const avaliacoesRef = useInView<HTMLElement>();

  const produtosVisiveis = produtosExpandidos
    ? produtos
    : produtos.slice(0, PRODUTOS_INICIAL);
  const temMaisProdutos =
    produtos.length > PRODUTOS_INICIAL && !produtosExpandidos;

  const prosCount = profissionais.length;
  const prosCarousel = prosCount >= PROS_CAROUSEL_MIN;
  const principal = profissionais[0];
  const demais = profissionais.slice(1);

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
              priority
            />
          ) : (
            <span className={`${oswald.className} ${styles.headerName}`}>
              {nome}
            </span>
          )}
        </div>
        <Link
          href={loginPath}
          className={`${oswald.className} ${styles.headerLogin}`}
        >
          Entrar
        </Link>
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
        <div className={styles.heroContent}>
          <p className={`${oswald.className} ${styles.heroSince}`}>
            Desde {ano}
          </p>
          <h1 className={`${oswald.className} ${styles.heroTitle}`}>{nome}</h1>
          <p className={styles.heroLead}>
            {fraseManifesto?.trim() ||
              truncate(sobre, 140) ||
              textos.craftCollective}
          </p>
          <AgendarCta
            loginPath={loginPath}
            className={`${oswald.className} ${styles.heroCta}`}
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
            <div className={styles.servicosIntro}>
              <div>
                <p className={`${oswald.className} ${styles.sectionLabel}`}>
                  Serviços
                </p>
                <h2
                  className={`${oswald.className} ${styles.servicosHeadline}`}
                >
{textos.craftCollective}
                </h2>
                <p className={styles.servicosDesc}>
                  {truncate(sobre, 180) ||
                    textos.craftServicesDesc}
                </p>
              </div>
              {servicosFoto ? (
                <div className={styles.servicosPhoto}>
                  <Image
                    src={servicosFoto}
                    alt=""
                    fill
                    sizes="480px"
                    loading="lazy"
                    className={styles.servicosPhotoImg}
                  />
                </div>
              ) : null}
            </div>
            <ServicosTable servicos={servicos} />
          </div>
        </section>
      ) : null}

      {mostrarProfissionais && profissionais.length > 0 ? (
        <section
          id="profissionais"
          ref={mastersRef.ref}
          className={`${styles.section} ${styles.sectionSurface} ${
            mastersRef.visible ? styles.revealVisible : styles.reveal
          }`}
          aria-label="Profissionais"
        >
          <div className={styles.sectionInner}>
            <p className={`${oswald.className} ${styles.sectionLabel}`}>
              {textoPublico(unidadeNicho, "Conheça nossos mestres", "Conheça a equipe")}
            </p>
            <h2 className={`${oswald.className} ${styles.sectionTitle}`}>
              {textoPublico(unidadeNicho, "Os mestres da casa", "Quem cuida do seu pet")}
            </h2>
            {prosCarousel ? (
              <ProfissionaisCarousel
                profissionais={profissionais}
                loginPath={loginPath}
              />
            ) : (
              <div className={styles.mastersGrid}>
                {principal ? (
                  <MasterCard
                    profissional={principal}
                    loginPath={loginPath}
                    large
                  />
                ) : null}
                {demais.map((profissional) => (
                  <MasterCard
                    key={profissional.id}
                    profissional={profissional}
                    loginPath={loginPath}
                  />
                ))}
              </div>
            )}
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
          className={`${styles.section} ${styles.sectionBlack} ${
            avaliacoesRef.visible ? styles.revealVisible : styles.reveal
          }`}
          aria-label="Depoimentos"
        >
          <div className={styles.sectionInner}>
            <p className={`${oswald.className} ${styles.sectionLabel}`}>
              Depoimentos
            </p>
            <h2 className={`${oswald.className} ${styles.sectionTitle}`}>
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
          className={`${styles.section} ${styles.sectionDark} ${
            produtosRef.visible ? styles.revealVisible : styles.reveal
          }`}
          aria-label="Produtos"
        >
          <div className={styles.sectionInner}>
            <p className={`${oswald.className} ${styles.sectionLabel}`}>
              Produtos
            </p>
            <h2 className={`${oswald.className} ${styles.sectionTitle}`}>
              Seleção da casa
            </h2>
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
                    <div className={styles.produtoFallback} aria-hidden />
                  )}
                  <div className={styles.produtoOverlay}>
                    <p className={`${oswald.className} ${styles.produtoName}`}>
                      {produto.nome}
                    </p>
                    <p className={`${oswald.className} ${styles.produtoPrice}`}>
                      {formatarMoeda(produto.precoAtual)}
                    </p>
                  </div>
                </ProdutoHotspot>
              ))}
            </div>
            {temMaisProdutos ? (
              <button
                type="button"
                className={`${oswald.className} ${styles.verTodos}`}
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
          className={`${styles.section} ${styles.sectionSurface} ${
            planosRef.visible ? styles.revealVisible : styles.reveal
          }`}
          aria-label="Planos"
        >
          <div className={styles.sectionInner}>
            <p className={`${oswald.className} ${styles.sectionLabel}`}>
              Planos
            </p>
            <h2 className={`${oswald.className} ${styles.sectionTitle}`}>
              Assinaturas
            </h2>
            <div className={styles.planosGrid}>
              {planos.map((plano) => (
                <article key={plano.id} className={styles.planoCard}>
                  <h3 className={`${oswald.className} ${styles.planoName}`}>
                    {plano.nome}
                  </h3>
                  {plano.descricao ? (
                    <p className={styles.planoDesc}>{plano.descricao}</p>
                  ) : null}
                  <p className={`${oswald.className} ${styles.planoPrice}`}>
                    {formatarMoeda(plano.preco)}
                  </p>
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
          <p className={`${oswald.className} ${styles.footerBrand}`}>{nome}</p>
          {temFooter ? (
            <div className={styles.footerGrid}>
              {temEnderecoVisivel ? (
                <div>
                  <p className={`${oswald.className} ${styles.footerLabel}`}>
                    Endereço
                  </p>
                  <p className={styles.footerText}>{enderecoExibicao}</p>
                  {mapsUrl ? (
                    <p className={styles.footerLinkWrap}>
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
                  <p className={`${oswald.className} ${styles.footerLabel}`}>
                    Horários
                  </p>
                  {horarioFuncionamento ? (
                    <p className={styles.footerText}>{horarioFuncionamento}</p>
                  ) : null}
                  {temTelefoneVisivel && telefone ? (
                    <p className={styles.footerText}>
                      <a href={`tel:${telefone}`} className={styles.footerLink}>
                        {telefone}
                      </a>
                    </p>
                  ) : null}
                </div>
              ) : null}
              {mostrarRedesSociais && redes.length > 0 ? (
                <div>
                  <p className={`${oswald.className} ${styles.footerLabel}`}>
                    Redes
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
          <div className={`${oswald.className} ${styles.footerBottom}`}>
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
