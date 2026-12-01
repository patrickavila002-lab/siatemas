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
import { ChevronLeft, ChevronRight, Clock, MapPin, Phone } from "lucide-react";
import localFont from "next/font/local";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import styles from "./tema-lavanda.module.css";

const LeafletMapLazy = dynamic(
  () =>
    import("@/components/maps/leaflet-map").then((module) => ({
      default: module.LeafletMapView,
    })),
  { ssr: false },
);

/* Lavanda é um tema moderno: uma sans só (Poppins), 300 no corpo e
   500/600 nos títulos. Nada de serifada. */
const poppins = localFont({
  src: [
    { path: "../../../../../public/fonts/poppins/300-normal.woff2", weight: "300", style: "normal" },
    { path: "../../../../../public/fonts/poppins/400-normal.woff2", weight: "400", style: "normal" },
    { path: "../../../../../public/fonts/poppins/500-normal.woff2", weight: "500", style: "normal" },
    { path: "../../../../../public/fonts/poppins/600-normal.woff2", weight: "600", style: "normal" },
  ],
  display: "swap",
});

/* A fonte vira variável para o CSS module alcançar também as seções
   compartilhadas (portfólio, FAQ, galeria). */
const FONT_VARS = {
  "--est-sans": poppins.style.fontFamily,
} as CSSProperties;

/* ── Hooks ─────────────────────────────────────────────── */

/** Fade-in + translateY ao entrar na viewport (mesmo pattern dos outros temas). */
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

/* ── Peças reutilizáveis ───────────────────────────────── */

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
      <h2 className={styles.sectionTitle}>{titulo}</h2>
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

function LavandaHeader({
  nome,
  logo,
  loginPath,
  mostrarServicos,
  mostrarProfissionais,
  temPortfolio,
  temContato,
  nicho,
  subSegmento,
}: {
  nome: string;
  logo: string | null;
  loginPath: string;
  mostrarServicos: boolean;
  mostrarProfissionais: boolean;
  temPortfolio: boolean;
  temContato: boolean;
  nicho?: string | null;
  subSegmento?: string | null;
}) {
  const v = vocabDe(nicho ?? "ESTETICA", subSegmento);

  return (
    <header className={styles.header}>
      <div className={styles.headerInner}>
        <a href="#topo" className={styles.headerBrand}>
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
        </a>
        <nav className={styles.headerNav} aria-label="Seções">
          {mostrarServicos ? <a href="#servicos">{v.servicos}</a> : null}
          {mostrarProfissionais ? <a href="#profissionais">{v.nossosProfissionais}</a> : null}
          {temPortfolio ? <a href="#trabalhos">Trabalhos</a> : null}
          {temContato ? <a href="#contato">Contato</a> : null}
        </nav>
        <div className={styles.headerActions}>
          <Link href={loginPath} className={styles.headerLogin}>
            Entrar
          </Link>
          <AgendarCta loginPath={loginPath} className={styles.ctaPill}>
            {v.ctaAgendarCurto}
          </AgendarCta>
        </div>
      </div>
    </header>
  );
}

/* ── 2. Hero ───────────────────────────────────────────── */

function LavandaHero({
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
      {/* Com foto: ela vira fundo sob um véu branco — o efeito etéreo do tema. */}
      {foto ? (
        <div className={styles.heroMedia} aria-hidden>
          <Image
            src={foto}
            alt=""
            fill
            priority
            sizes="100vw"
            className={styles.heroMediaImg}
          />
          <span className={styles.heroVeu} />
        </div>
      ) : null}

      <div className={styles.heroInner}>
        <p className={styles.heroEyebrow}>{eyebrow}</p>
        <h1 className={styles.heroTitle}>{nome}</h1>
        <div className={styles.heroRule} aria-hidden />
        <p className={styles.heroSubtitle}>{subtitle}</p>
        <div className={styles.heroActions}>
          <AgendarCta loginPath={loginPath} className={`${styles.ctaPill} ${styles.heroCta}`}>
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
    </section>
  );
}

/* ── 3. Serviços ───────────────────────────────────────── */

function LavandaServicos({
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
    <RevealSection
      id="servicos"
      ariaLabel={copy.servicosTitulo}
      className={`${styles.section} ${styles.sectionBgSurface}`}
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
                      <span className={styles.servicoNome}>{servico.nome}</span>
                      <span className={styles.servicoFooter}>
                        <span className={styles.servicoMeta}>
                          {formatarDuracao(servico.duracaoMinutos)}
                        </span>
                        <span className={styles.servicoPreco}>{formatarMoeda(servico.preco)}</span>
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
  );
}

/* ── 4. Profissionais ──────────────────────────────────── */

function LavandaEquipe({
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
    <RevealSection
      id="profissionais"
      ariaLabel={copy.equipeTitulo}
      className={`${styles.section} ${styles.sectionBgBase}`}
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
              {/* Fita superior com degradê accent → secundária: a assinatura do card. */}
              <span className={styles.equipeFita} aria-hidden />
              <div className={styles.equipeFoto}>
                {profissional.foto ? (
                  <Image
                    src={profissional.foto}
                    alt={profissional.nome}
                    fill
                    sizes="(max-width: 639px) 90vw, (max-width: 1023px) 45vw, 340px"
                    className={styles.equipeFotoImg}
                  />
                ) : (
                  <span className={styles.equipeInicial}>
                    {profissional.nome.charAt(0).toUpperCase()}
                  </span>
                )}
              </div>
              <div className={styles.equipeBody}>
                <h3 className={styles.equipeNome}>{profissional.nome}</h3>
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
  );
}

/* ── 5. Sobre ──────────────────────────────────────────── */

function LavandaSobre({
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
      className={`${styles.section} ${styles.sectionBgSurface}`}
    >
      {foto ? (
        <div className={styles.sobreGrid}>
          <div>{texto}</div>
          <div className={styles.sobreFoto}>
            <Image
              src={foto}
              alt={`Ambiente ${nome}`}
              fill
              sizes="(max-width: 899px) 90vw, 45vw"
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

/* ── 7. Avaliações — carrossel com scroll-snap ─────────── */

function LavandaAvaliacoes({
  avaliacoes,
  nicho,
  subSegmento,
}: {
  avaliacoes: TenantPublicPageProps["avaliacoes"];
  nicho: string | null | undefined;
  subSegmento: string | null | undefined;
}) {
  const copy = copyOnepageEstetica(nicho, subSegmento);
  const trilhoRef = useRef<HTMLDivElement | null>(null);
  // Com 1 ou 2 depoimentos tudo cabe na tela: sem setas, cards centralizados.
  const comSetas = avaliacoes.length > 2;

  const rolar = useCallback((direcao: -1 | 1) => {
    const trilho = trilhoRef.current;
    if (!trilho) return;
    const primeiro = trilho.firstElementChild as HTMLElement | null;
    const passo = primeiro ? primeiro.offsetWidth + 24 : trilho.clientWidth;
    trilho.scrollBy({ left: passo * direcao, behavior: "smooth" });
  }, []);

  return (
    <RevealSection
      id="avaliacoes"
      ariaLabel={copy.avaliacoesTitulo}
      className={`${styles.section} ${styles.sectionBgSurface}`}
    >
      <SectionHeading label="Depoimentos" titulo={copy.avaliacoesTitulo} />
      {avaliacoes.length === 0 ? (
        <p className={styles.empty}>{copy.avaliacoesVazio}</p>
      ) : (
        <div className={styles.avaliacaoWrap}>
          {comSetas ? (
            <button
              type="button"
              className={`${styles.avaliacaoSeta} ${styles.avaliacaoSetaPrev}`}
              aria-label="Depoimento anterior"
              onClick={() => rolar(-1)}
            >
              <ChevronLeft className={styles.avaliacaoSetaSvg} aria-hidden />
            </button>
          ) : null}

          <div
            ref={trilhoRef}
            className={`${styles.avaliacaoTrilho} ${comSetas ? "" : styles.avaliacaoTrilhoCentro}`}
          >
            {avaliacoes.slice(0, 8).map((avaliacao) => (
              <article key={avaliacao.id} className={styles.avaliacaoCard}>
                <span className={styles.avaliacaoAspas} aria-hidden>
                  &ldquo;
                </span>
                <div className={styles.avaliacaoConteudo}>
                  <p className={styles.estrelas} aria-label={`${avaliacao.nota} de 5`}>
                    {"★".repeat(avaliacao.nota)}
                    {"☆".repeat(Math.max(0, 5 - avaliacao.nota))}
                  </p>
                  <p className={styles.avaliacaoTexto}>{avaliacao.comentario}</p>
                  <p className={styles.avaliacaoAutor}>{avaliacao.autorNome}</p>
                  <p className={styles.avaliacaoData}>{formatarData(avaliacao.criadaEm)}</p>
                </div>
              </article>
            ))}
          </div>

          {comSetas ? (
            <button
              type="button"
              className={`${styles.avaliacaoSeta} ${styles.avaliacaoSetaNext}`}
              aria-label="Próximo depoimento"
              onClick={() => rolar(1)}
            >
              <ChevronRight className={styles.avaliacaoSetaSvg} aria-hidden />
            </button>
          ) : null}
        </div>
      )}
    </RevealSection>
  );
}

/* ── Pacotes & Produtos ────────────────────────────────── */

function LavandaPacotes({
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
      className={`${styles.section} ${styles.sectionBgBase}`}
    >
      <SectionHeading label="Pacotes" titulo={copy.pacotesTitulo} lead={copy.pacotesSubtitulo} />
      <div className={styles.cardGrid}>
        {planos.map((plano) => {
          const mensagem = `Olá! Tenho interesse no pacote ${plano.nome} (${formatarMoeda(plano.preco)}).`;
          const href = telefone?.trim() ? buildWhatsAppLink(telefone, mensagem) : null;
          return (
            <article key={plano.id} className={styles.pacoteCard}>
              <h3 className={styles.pacoteNome}>{plano.nome}</h3>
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
                  className={`${styles.ctaPill} ${styles.pacoteCta}`}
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

function LavandaProdutos({ produtos }: { produtos: TenantPublicPageProps["produtos"] }) {
  if (produtos.length === 0) return null;

  return (
    <RevealSection
      id="produtos"
      ariaLabel="Produtos"
      className={`${styles.section} ${styles.sectionBgSurface}`}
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
            <h3 className={styles.produtoNome}>{produto.nome}</h3>
            <p className={styles.produtoPreco}>{formatarMoeda(produto.precoAtual)}</p>
          </ProdutoHotspot>
        ))}
      </div>
    </RevealSection>
  );
}

/* ── 8. Contato ────────────────────────────────────────── */

function LavandaContato({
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
      className={`${styles.section} ${styles.sectionBgBase} ${styles.contato}`}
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
                <MapPin className={styles.contatoIconSvg} aria-hidden />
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
                <Clock className={styles.contatoIconSvg} aria-hidden />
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
                <Phone className={styles.contatoIconSvg} aria-hidden />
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
              className={`${styles.ctaPill} ${styles.whatsappCta}`}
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

function LavandaFooter({ nome, copyFooter }: { nome: string; copyFooter: string }) {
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

export function TemaEsteticaLavanda(props: TenantPublicPageProps) {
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
    <div className={`${poppins.className} ${styles.root}`} style={FONT_VARS}>
      <LavandaHeader
        nome={nome}
        logo={logo}
        loginPath={loginPath}
        mostrarServicos={mostrarServicos}
        mostrarProfissionais={mostrarProfissionais}
        temPortfolio={portfolioItens.length > 0}
        temContato={temContato}
        nicho={unidadeNicho}
        subSegmento={unidadeSubSegmento}
      />

      <LavandaHero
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
        <LavandaServicos
          servicos={servicos}
          nicho={unidadeNicho}
          subSegmento={unidadeSubSegmento}
        />
      ) : null}

      {mostrarProfissionais ? (
        <LavandaEquipe
          profissionais={profissionais}
          nicho={unidadeNicho}
          subSegmento={unidadeSubSegmento}
        />
      ) : null}

      {sobre.trim() ? <LavandaSobre nome={nome} sobre={sobre} foto={sobreFoto} /> : null}

      {portfolioItens.length > 0 ? (
        <div className={styles.secaoCompartilhada}>
          <PortfolioTrabalhosSecao
            itens={portfolioItens}
            mostrarProfissional={profissionais.length > 1}
          />
        </div>
      ) : null}

      {mostrarAvaliacoes ? (
        <LavandaAvaliacoes
          avaliacoes={avaliacoes}
          nicho={unidadeNicho}
          subSegmento={unidadeSubSegmento}
        />
      ) : null}

      <LavandaPacotes
        planos={planos}
        telefone={telefone}
        nicho={unidadeNicho}
        subSegmento={unidadeSubSegmento}
      />

      <LavandaProdutos produtos={produtos} />

      <StoreFaqGaleriaSections
        faqs={faqs}
        galeria={galeriaFotos.length ? galeriaFotos : undefined}
        className={styles.secaoCompartilhada}
      />

      {temContato ? (
        <LavandaContato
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

      <LavandaFooter nome={nome} copyFooter={copy.footer} />
    </div>
  );
}
