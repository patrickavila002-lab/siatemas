"use client";

import { AgendarCta } from "@/components/store/agendar-cta";
import { ServicoExpandivel } from "@/components/store/servico-expandivel";
import {
  ProdutoHotspot,
  ProfissionalHotspot,
  StoreFaqGaleriaSections,
} from "@/components/store/store-hotspots";
import { destacarNome } from "@/components/tenant-public/destacar-nome";
import { PortfolioTrabalhosSecao } from "@/components/tenant-public/portfolio-secao";
import { ServicoIconInline } from "@/components/tenant-public/servico-icon-inline";
import { SOCIAL_ICONS } from "@/components/tenant-public/social-icons";
import type { TenantPublicPageProps } from "@/components/tenant-public/types";
import {
  agrupaServicosEstetica,
  copyOnepageEstetica,
  heroSubtitleEstetica,
} from "@/lib/estetica-onepage";
import { formatarData, formatarDuracao, formatarMoeda } from "@/lib/format";
import { resolveHeroPhotos } from "@/lib/hero-effects";
import { eyebrowPublico, vocabDe } from "@/lib/nicho-vocabulario";
import { resolverRedesSociaisPublicas } from "@/lib/redes-sociais";
import { buildWhatsAppLink } from "@/lib/whatsapp";
import localFont from "next/font/local";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import styles from "./tema-black.module.css";

const LeafletMapLazy = dynamic(
  () =>
    import("@/components/maps/leaflet-map").then((module) => ({
      default: module.LeafletMapView,
    })),
  { ssr: false },
);

const cormorant = localFont({
  src: [
    { path: "../../../../../public/fonts/cormorant-garamond/300-normal.woff2", weight: "300", style: "normal" },
    { path: "../../../../../public/fonts/cormorant-garamond/400-normal.woff2", weight: "400", style: "normal" },
    { path: "../../../../../public/fonts/cormorant-garamond/500-normal.woff2", weight: "500", style: "normal" },
    { path: "../../../../../public/fonts/cormorant-garamond/600-normal.woff2", weight: "600", style: "normal" },
  ],
  display: "swap",
});

const outfit = localFont({
  src: [
    { path: "../../../../../public/fonts/outfit/300-normal.woff2", weight: "300", style: "normal" },
    { path: "../../../../../public/fonts/outfit/400-normal.woff2", weight: "400", style: "normal" },
    { path: "../../../../../public/fonts/outfit/500-normal.woff2", weight: "500", style: "normal" },
  ],
  display: "swap",
});

/* ── Hooks ─────────────────────────────────────────────── */

function useScrolled() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 32);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return scrolled;
}

/** Fade-in + translateY ao entrar na viewport (mesmo pattern dos temas de barbearia). */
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

/* ── Divisores SVG (inline, sem arquivo externo) ─────────

   O path preenche a METADE DE CIMA da onda: a cor do fill é a da seção
   anterior e o fundo do container é o da seção seguinte — assim a emenda
   some. `from` diz de qual seção a onda está descendo.                    */

const DIVIDER_FILL: Record<"deep" | "bg" | "surface", string> = {
  deep: styles.dividerFromDeep,
  bg: styles.dividerFromBg,
  surface: styles.dividerFromSurface,
};

type DividerProps = { from: "deep" | "bg" | "surface" };

/** Mesma curva espelhada na horizontal, para as seções não repetirem o desenho. */
function DividerWaveInvert({ from }: DividerProps) {
  return (
    <svg
      className={styles.divider}
      viewBox="0 0 1440 80"
      preserveAspectRatio="none"
      aria-hidden
      focusable="false"
    >
      <path className={DIVIDER_FILL[from]} d="M1440,0 C960,80 480,0 0,80 L0,0 Z" />
    </svg>
  );
}

/* ── Ícones do contato (herdam a cor dourada via CSS) ──── */

function IconPin() {
  return (
    <svg className={styles.contatoIconSvg} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M12 21s7-5.6 7-11a7 7 0 1 0-14 0c0 5.4 7 11 7 11z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="10" r="2.5" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

function IconClock() {
  return (
    <svg className={styles.contatoIconSvg} viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.5" />
      <path d="M12 7v5.2l3.2 2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function IconPhone() {
  return (
    <svg className={styles.contatoIconSvg} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M6.2 3.5h3l1.5 3.8-2 1.4a12 12 0 0 0 5.6 5.6l1.4-2 3.8 1.5v3a1.7 1.7 0 0 1-1.8 1.7A15.6 15.6 0 0 1 4.5 5.3 1.7 1.7 0 0 1 6.2 3.5z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/* ── Cabeçalho de seção reutilizável ───────────────────── */

function SectionHeading({
  label,
  titulo,
  lead,
}: {
  label: string;
  titulo: string;
  lead?: string | null;
}) {
  return (
    <>
      <p className={styles.sectionLabel}>{label}</p>
      <h2 className={`${cormorant.className} ${styles.sectionTitle}`}>{titulo}</h2>
      <div className={styles.sectionRule} aria-hidden />
      {lead ? <p className={styles.sectionLead}>{lead}</p> : null}
    </>
  );
}

/** Section com reveal — evita repetir o par ref/className em toda seção. */
function RevealSection({
  id,
  ariaLabel,
  className,
  children,
}: {
  id?: string;
  ariaLabel: string;
  className: string;
  children: ReactNode;
}) {
  const { ref, visible } = useInView<HTMLElement>();
  return (
    <section
      id={id}
      ref={ref}
      aria-label={ariaLabel}
      className={`${className} ${visible ? styles.revealVisible : styles.reveal}`}
    >
      <div className={styles.sectionInner}>{children}</div>
    </section>
  );
}

/* ── 1. Header ─────────────────────────────────────────── */

function DouradoHeader({
  nome,
  logo,
  loginPath,
  nicho,
  subSegmento,
}: {
  nome: string;
  logo: string | null;
  loginPath: string;
  nicho?: string | null;
  subSegmento?: string | null;
}) {
  const scrolled = useScrolled();
  const v = vocabDe(nicho ?? "ESTETICA", subSegmento);

  return (
    <header className={`${styles.header} ${scrolled ? styles.headerScrolled : ""}`}>
      <div className={styles.headerInner}>
        <a href="#topo" className={styles.headerBrand}>
          {logo ? (
            <Image src={logo} alt={nome} width={260} height={60} className={styles.headerLogo} priority />
          ) : (
            <span className={`${cormorant.className} ${styles.headerName}`}>{nome}</span>
          )}
        </a>
        <div className={styles.headerActions}>
          <Link href={loginPath} className={styles.headerLogin}>
            Entrar
          </Link>
          <AgendarCta loginPath={loginPath} className={styles.ctaGold}>
            {v.ctaAgendarCurto}
          </AgendarCta>
        </div>
      </div>
    </header>
  );
}

/* ── 2. Hero ───────────────────────────────────────────── */

function DouradoHero({
  nome,
  subtitle,
  eyebrow,
  foto,
  loginPath,
  instagramUrl,
  nicho,
  subSegmento,
}: {
  nome: string;
  subtitle: string;
  eyebrow: string;
  foto: string | null;
  loginPath: string;
  instagramUrl: string | null;
  nicho?: string | null;
  subSegmento?: string | null;
}) {
  const v = vocabDe(nicho ?? "ESTETICA", subSegmento);
  const copy = copyOnepageEstetica(nicho ?? "ESTETICA", subSegmento);

  return (
    <section
      id="topo"
      className={`${styles.hero} ${foto ? styles.heroComFoto : styles.heroSemFoto}`}
      aria-label="Capa"
    >
      {foto ? (
        <div className={styles.heroBg} aria-hidden>
          <Image
            src={foto}
            alt=""
            fill
            priority
            sizes="100vw"
            className={styles.heroBgImg}
          />
          <span className={styles.heroOverlay} />
        </div>
      ) : null}

      <div className={styles.heroInner}>
        <div className={styles.heroCopy}>
          <p className={styles.heroEyebrow}>{eyebrow}</p>
          <h1 className={`${cormorant.className} ${styles.heroTitle}`}>{nome}</h1>
          <div className={styles.heroRule} aria-hidden />
          <p className={styles.heroSubtitle}>{subtitle}</p>
          <div className={styles.heroActions}>
            <AgendarCta loginPath={loginPath} className={`${styles.ctaGold} ${styles.heroCta}`}>
              {v.ctaAgendar}
            </AgendarCta>
            {instagramUrl ? (
              <a
                href={instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.heroSecondary}
              >
                {copy.instagramCta}
              </a>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ── 3. Serviços ───────────────────────────────────────── */

function DouradoServicos({
  servicos,
  nicho,
  subSegmento,
}: {
  servicos: TenantPublicPageProps["servicos"];
  nicho: string | null | undefined;
  subSegmento: string | null | undefined;
}) {
  const copy = copyOnepageEstetica(nicho, subSegmento);
  const v = vocabDe(nicho, subSegmento);
  const grupos = agrupaServicosEstetica(servicos);

  return (
    <div className={styles.sectionBgSurface}>
      <RevealSection
        id="servicos"
        ariaLabel={copy.servicosTitulo}
        className={`${styles.section} ${styles.sectionFlush}`}
      >
        <SectionHeading
          label={v.servicos}
          titulo={copy.servicosTitulo}
          lead={copy.servicosSubtitulo}
        />
        {servicos.length === 0 ? (
          <p className={styles.empty}>{copy.servicosVazio}</p>
        ) : (
          grupos.map((grupo) => (
            <div key={grupo.categoria ?? "todos"} className={styles.grupo}>
              {grupo.categoria ? <h3 className={styles.grupoTitulo}>{grupo.categoria}</h3> : null}
              <div className={styles.servicoGrid}>
                {grupo.itens.map((servico) => (
                  <ServicoExpandivel
                    key={servico.id}
                    servico={servico}
                    className={styles.servicoCard}
                    trigger={({ open, toggle }) => (
                      <button
                        type="button"
                        onClick={toggle}
                        aria-expanded={open}
                        className={styles.servicoTrigger}
                      >
                        <span className={styles.servicoIcon}>
                          <ServicoIconInline
                            iconeSlug={servico.iconeSlug}
                            imagemUrl={servico.imagemUrl}
                            nome={servico.nome}
                            size={24}
                          />
                        </span>
                        <span className={`${cormorant.className} ${styles.servicoNome}`}>
                          {servico.nome}
                        </span>
                        {servico.descricao ? (
                          <span className={styles.servicoDesc}>{servico.descricao}</span>
                        ) : null}
                        <span className={styles.servicoFooter}>
                          <span className={styles.servicoMeta}>
                            {formatarDuracao(servico.duracaoMinutos)}
                          </span>
                          <span className={styles.servicoPreco}>
                            {formatarMoeda(servico.preco)}
                          </span>
                        </span>
                      </button>
                    )}
                  />
                ))}
              </div>
            </div>
          ))
        )}
      </RevealSection>
    </div>
  );
}

/* ── 4. Profissionais ──────────────────────────────────── */

function DouradoEquipe({
  profissionais,
  nicho,
  subSegmento,
}: {
  profissionais: TenantPublicPageProps["profissionais"];
  nicho: string | null | undefined;
  subSegmento: string | null | undefined;
}) {
  const copy = copyOnepageEstetica(nicho, subSegmento);
  const v = vocabDe(nicho, subSegmento);

  return (
    <div className={styles.sectionBgBase}>
      <DividerWaveInvert from="surface" />
      <RevealSection
        id="profissionais"
        ariaLabel={copy.equipeTitulo}
        className={`${styles.section} ${styles.sectionFlush}`}
      >
        <SectionHeading
          label={v.profissionais}
          titulo={copy.equipeTitulo}
          lead={copy.equipeSubtitulo}
        />
        {profissionais.length === 0 ? (
          <p className={styles.empty}>{copy.equipeVazio}</p>
        ) : (
          <div className={styles.equipeGrid}>
            {profissionais.map((profissional) => (
              <ProfissionalHotspot
                key={profissional.id}
                profissional={profissional}
                className={styles.equipeCard}
              >
                <div className={styles.equipeFoto}>
                  {profissional.foto ? (
                    <Image
                      src={profissional.foto}
                      alt={profissional.nome}
                      fill
                      sizes="200px"
                      className={styles.equipeFotoImg}
                    />
                  ) : (
                    <span className={`${cormorant.className} ${styles.equipeInicial}`}>
                      {profissional.nome.charAt(0).toUpperCase()}
                    </span>
                  )}
                </div>
                <div>
                  <h3 className={`${cormorant.className} ${styles.equipeNome}`}>
                    {profissional.nome}
                  </h3>
                  {profissional.especialidade ? (
                    <p className={styles.equipeEsp}>{profissional.especialidade}</p>
                  ) : null}
                  {profissional.notaMedia && profissional.totalAvaliacoes ? (
                    <p className={styles.equipeNota}>
                      {profissional.notaMedia.toFixed(1)} ★ · {profissional.totalAvaliacoes}{" "}
                      {profissional.totalAvaliacoes === 1 ? "avaliação" : "avaliações"}
                    </p>
                  ) : null}
                </div>
              </ProfissionalHotspot>
            ))}
          </div>
        )}
      </RevealSection>
    </div>
  );
}

/* ── 5. Sobre ──────────────────────────────────────────── */

function DouradoSobre({
  nome,
  sobre,
  foto,
}: {
  nome: string;
  sobre: string;
  foto: string | null;
}) {
  const texto = (
    <>
      <SectionHeading label="Sobre" titulo={nome} />
      <p className={styles.sobreTexto}>{destacarNome(sobre, nome, styles.sobreDestaque)}</p>
    </>
  );

  return (
    <RevealSection
      id="sobre"
      ariaLabel="Sobre"
      className={`${styles.section} ${styles.sectionBgDeep}`}
    >
      {foto ? (
        <div className={styles.sobreGrid}>
          <div>{texto}</div>
          <div className={styles.sobreFoto}>
            <Image
              src={foto}
              alt={`Ambiente ${nome}`}
              fill
              sizes="(max-width: 1023px) 90vw, 45vw"
              loading="lazy"
              className={styles.sobreFotoImg}
            />
          </div>
        </div>
      ) : (
        <div className={styles.sobreCentro}>{texto}</div>
      )}
    </RevealSection>
  );
}

/* ── 7. Avaliações ─────────────────────────────────────── */

function DouradoAvaliacoes({
  avaliacoes,
  nicho,
  subSegmento,
}: {
  avaliacoes: TenantPublicPageProps["avaliacoes"];
  nicho: string | null | undefined;
  subSegmento: string | null | undefined;
}) {
  const copy = copyOnepageEstetica(nicho, subSegmento);

  return (
    <RevealSection
      id="avaliacoes"
      ariaLabel={copy.avaliacoesTitulo}
      className={`${styles.section} ${styles.sectionBgBase}`}
    >
      <SectionHeading label="Depoimentos" titulo={copy.avaliacoesTitulo} />
      {avaliacoes.length === 0 ? (
        <p className={styles.empty}>{copy.avaliacoesVazio}</p>
      ) : (
        <div className={styles.avaliacaoGrid}>
          {avaliacoes.slice(0, 6).map((avaliacao) => (
            <article key={avaliacao.id} className={styles.avaliacaoCard}>
              <span className={`${cormorant.className} ${styles.avaliacaoAspas}`} aria-hidden>
                &ldquo;
              </span>
              <div className={styles.avaliacaoConteudo}>
                <p className={styles.estrelas} aria-label={`${avaliacao.nota} de 5`}>
                  {"★".repeat(avaliacao.nota)}
                  {"☆".repeat(Math.max(0, 5 - avaliacao.nota))}
                </p>
                <p className={styles.avaliacaoTexto}>{avaliacao.comentario}</p>
                <p className={`${cormorant.className} ${styles.avaliacaoAutor}`}>
                  {avaliacao.autorNome}
                </p>
                <p className={styles.avaliacaoData}>{formatarData(avaliacao.criadaEm)}</p>
              </div>
            </article>
          ))}
        </div>
      )}
    </RevealSection>
  );
}

/* ── Pacotes & Produtos ────────────────────────────────── */

function DouradoPacotes({
  planos,
  telefone,
  nicho,
  subSegmento,
}: {
  planos: TenantPublicPageProps["planos"];
  telefone: string | null;
  nicho: string | null | undefined;
  subSegmento: string | null | undefined;
}) {
  const copy = copyOnepageEstetica(nicho, subSegmento);
  const v = vocabDe(nicho, subSegmento);
  if (planos.length === 0) return null;

  return (
    <RevealSection
      id="pacotes"
      ariaLabel={copy.pacotesTitulo}
      className={`${styles.section} ${styles.sectionBgSurface}`}
    >
      <SectionHeading
        label="Pacotes"
        titulo={copy.pacotesTitulo}
        lead={copy.pacotesSubtitulo}
      />
      <div className={styles.cardGrid}>
        {planos.map((plano) => {
          const mensagem = `Olá! Tenho interesse no pacote ${plano.nome} (${formatarMoeda(plano.preco)}).`;
          const href = telefone?.trim() ? buildWhatsAppLink(telefone, mensagem) : null;
          return (
            <article key={plano.id} className={styles.pacoteCard}>
              <h3 className={`${cormorant.className} ${styles.pacoteNome}`}>{plano.nome}</h3>
              {plano.descricao ? <p className={styles.pacoteDesc}>{plano.descricao}</p> : null}
              {plano.servicos.length > 0 ? (
                <p className={styles.pacoteMeta}>
                  {plano.servicos.map((servico) => servico.nome).join(" · ")}
                </p>
              ) : null}
              <p className={styles.pacotePreco}>{formatarMoeda(plano.preco)}</p>
              {href ? (
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${styles.ctaGold} ${styles.pacoteCta}`}
                >
                  {v.ctaAgendarCurto}
                </a>
              ) : null}
            </article>
          );
        })}
      </div>
    </RevealSection>
  );
}

function DouradoProdutos({ produtos }: { produtos: TenantPublicPageProps["produtos"] }) {
  if (produtos.length === 0) return null;

  return (
    <RevealSection
      id="produtos"
      ariaLabel="Produtos"
      className={`${styles.section} ${styles.sectionBgBase}`}
    >
      <SectionHeading label="Produtos" titulo="Cuidados para o dia a dia" />
      <div className={`${styles.cardGrid} ${styles.produtoGrid}`}>
        {produtos.slice(0, 8).map((produto) => (
          <ProdutoHotspot key={produto.id} produto={produto} className={styles.produtoCard}>
            <div className={styles.produtoFoto}>
              {produto.foto ? (
                <Image
                  src={produto.foto}
                  alt={produto.nome}
                  fill
                  sizes="220px"
                  loading="lazy"
                  className={styles.produtoFotoImg}
                />
              ) : null}
            </div>
            <h3 className={`${cormorant.className} ${styles.produtoNome}`}>{produto.nome}</h3>
            <p className={styles.produtoPreco}>{formatarMoeda(produto.precoAtual)}</p>
          </ProdutoHotspot>
        ))}
      </div>
    </RevealSection>
  );
}

/* ── 8. Contato ────────────────────────────────────────── */

function DouradoContato({
  nome,
  endereco,
  horario,
  telefone,
  whatsappTelefone,
  latitude,
  longitude,
  redes,
  nicho,
  subSegmento,
}: {
  nome: string;
  endereco: string | null;
  horario: string | null;
  telefone: string | null;
  whatsappTelefone: string | null;
  latitude: number | null;
  longitude: number | null;
  redes: ReturnType<typeof resolverRedesSociaisPublicas>;
  nicho: string | null | undefined;
  subSegmento: string | null | undefined;
}) {
  const copy = copyOnepageEstetica(nicho, subSegmento);
  const temMapa = latitude !== null && longitude !== null;
  const mapsUrl = temMapa ? `https://www.google.com/maps?q=${latitude},${longitude}` : null;
  const whatsappUrl = whatsappTelefone?.trim()
    ? buildWhatsAppLink(whatsappTelefone, copy.contatoWhatsapp)
    : null;

  return (
    <RevealSection
      id="contato"
      ariaLabel="Contato"
      className={`${styles.section} ${styles.sectionBgSurface}`}
    >
      <SectionHeading
        label="Visite"
        titulo={copy.localizacaoTitulo}
        lead={copy.localizacaoSubtitulo}
      />
      <div className={styles.contatoGrid}>
        <div className={styles.contatoInfo}>
          {endereco ? (
            <div className={styles.contatoItem}>
              <span className={styles.contatoIcon}>
                <IconPin />
              </span>
              <div>
                <p className={styles.contatoLabel}>Endereço</p>
                <p className={styles.contatoTexto}>{endereco}</p>
                {mapsUrl ? (
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.contatoLink}
                  >
                    Como chegar
                  </a>
                ) : null}
              </div>
            </div>
          ) : null}

          {horario ? (
            <div className={styles.contatoItem}>
              <span className={styles.contatoIcon}>
                <IconClock />
              </span>
              <div>
                <p className={styles.contatoLabel}>Horário</p>
                <p className={styles.contatoTexto}>{horario}</p>
              </div>
            </div>
          ) : null}

          {telefone ? (
            <div className={styles.contatoItem}>
              <span className={styles.contatoIcon}>
                <IconPhone />
              </span>
              <div>
                <p className={styles.contatoLabel}>Telefone</p>
                <p className={styles.contatoTexto}>
                  <a href={`tel:${telefone}`} className={styles.contatoLink}>
                    {telefone}
                  </a>
                </p>
              </div>
            </div>
          ) : null}

          {whatsappUrl ? (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`${styles.ctaGold} ${styles.whatsappCta}`}
              aria-label={`Falar com ${nome} no WhatsApp`}
            >
              Falar no WhatsApp
            </a>
          ) : null}

          {redes.length > 0 ? (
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
                    <Icon className={styles.socialSvg} />
                  </a>
                );
              })}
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
      </div>
    </RevealSection>
  );
}

/* ── 9. Footer ─────────────────────────────────────────── */

function DouradoFooter({ nome, copyFooter }: { nome: string; copyFooter: string }) {
  return (
    <footer className={styles.footer}>
      <div className={styles.footerInner}>
        <span>
          © <span suppressHydrationWarning>{new Date().getFullYear()}</span> {nome}
        </span>
        <span>{copyFooter}</span>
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
  );
}

/* ── Tema ──────────────────────────────────────────────── */

export function TemaEsteticaBlack(props: TenantPublicPageProps) {
  const {
    nome,
    sobre,
    fraseManifesto,
    logo,
    fotoCapa,
    fotosHero,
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
    instagram,
    facebook,
    tiktok,
    youtube,
    siteUrl,
    endereco,
    enderecoFormatado,
    horarioFuncionamento,
    telefone,
    latitude,
    longitude,
    unidadeNicho,
    unidadeSubSegmento,
  } = props;

  const copy = copyOnepageEstetica(unidadeNicho, unidadeSubSegmento);
  const heroPhotos = resolveHeroPhotos(fotosHero, fotoCapa);
  const heroFoto = heroPhotos[0] ?? null;
  // Segunda foto para o "sobre"; se só existe uma, o bloco vira coluna única.
  const sobreFoto = heroPhotos[1] ?? (heroFoto ? null : fotoCapa) ?? null;

  const redes = resolverRedesSociaisPublicas({ instagram, facebook, tiktok, youtube, siteUrl });
  const instagramUrl = redes.find((rede) => rede.tipo === "instagram")?.url ?? null;
  const enderecoExibicao = enderecoFormatado ?? endereco;
  const temEndereco = mostrarEndereco && Boolean(enderecoExibicao || (latitude && longitude));
  const temContato =
    temEndereco ||
    (mostrarTelefone && Boolean(telefone)) ||
    Boolean(horarioFuncionamento) ||
    (mostrarRedesSociais && redes.length > 0);

  const subtitle = heroSubtitleEstetica(fraseManifesto, unidadeNicho, unidadeSubSegmento);
  const eyebrow = eyebrowPublico(unidadeNicho, unidadeSubSegmento, "Estética");

  return (
    <div className={`${outfit.className} ${styles.root}`}>
      <DouradoHeader
        nome={nome}
        logo={logo}
        loginPath={loginPath}
        nicho={unidadeNicho}
        subSegmento={unidadeSubSegmento}
      />

      <DouradoHero
        nome={nome}
        subtitle={subtitle}
        eyebrow={eyebrow}
        foto={heroFoto}
        loginPath={loginPath}
        instagramUrl={mostrarRedesSociais ? instagramUrl : null}
        nicho={unidadeNicho}
        subSegmento={unidadeSubSegmento}
      />

      {mostrarServicos ? (
        <DouradoServicos
          servicos={servicos}
          nicho={unidadeNicho}
          subSegmento={unidadeSubSegmento}
        />
      ) : null}

      {mostrarProfissionais ? (
        <DouradoEquipe
          profissionais={profissionais}
          nicho={unidadeNicho}
          subSegmento={unidadeSubSegmento}
        />
      ) : null}

      {sobre.trim() ? <DouradoSobre nome={nome} sobre={sobre} foto={sobreFoto} /> : null}

      {portfolioItens.length > 0 ? (
        <div className={styles.portfolioWrap}>
          <PortfolioTrabalhosSecao
            itens={portfolioItens}
            mostrarProfissional={profissionais.length > 1}
          />
        </div>
      ) : null}

      {mostrarAvaliacoes ? (
        <DouradoAvaliacoes
          avaliacoes={avaliacoes}
          nicho={unidadeNicho}
          subSegmento={unidadeSubSegmento}
        />
      ) : null}

      <DouradoPacotes
        planos={planos}
        telefone={telefone}
        nicho={unidadeNicho}
        subSegmento={unidadeSubSegmento}
      />

      <DouradoProdutos produtos={produtos} />

      <StoreFaqGaleriaSections
        faqs={faqs}
        galeria={galeriaFotos.length ? galeriaFotos : undefined}
        className={styles.sectionBgSurface}
      />

      {temContato ? (
        <DouradoContato
          nome={nome}
          endereco={temEndereco ? enderecoExibicao : null}
          horario={horarioFuncionamento}
          telefone={mostrarTelefone ? telefone : null}
          whatsappTelefone={mostrarWhatsapp ? telefone : null}
          latitude={mostrarEndereco ? latitude : null}
          longitude={mostrarEndereco ? longitude : null}
          redes={mostrarRedesSociais ? redes : []}
          nicho={unidadeNicho}
          subSegmento={unidadeSubSegmento}
        />
      ) : null}

      <DouradoFooter nome={nome} copyFooter={copy.footer} />
    </div>
  );
}
