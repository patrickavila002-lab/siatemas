import { StoreFaqGaleriaSections } from "@/components/store/store-hotspots";
import { PortfolioTrabalhosSecao } from "@/components/tenant-public/portfolio-secao";
import type { TenantPublicPageProps } from "@/components/tenant-public/types";
import {
  copyOnepageEstetica,
  heroSubtitleEstetica,
} from "@/lib/estetica-onepage";
import { eyebrowPublico, vocabDe } from "@/lib/nicho-vocabulario";
import { resolverRedesSociaisPublicas } from "@/lib/redes-sociais";
import { resolveHeroPhotos } from "@/lib/hero-effects";
import {
  isTemaEsteticaSlug,
  type TemaSlugEstetica,
} from "@/lib/tenant-site-themes";
import localFont from "next/font/local";
import {
  EsteticaEquipe,
  EsteticaPacotes,
  EsteticaProdutos,
  EsteticaServicos,
} from "./estetica-catalogo";
import { EsteticaAvaliacoes, EsteticaContato } from "./estetica-contato";
import {
  EsteticaFooter,
  EsteticaHeader,
  EsteticaHero,
} from "./estetica-hero";
import styles from "./tema-estetica.module.css";

const cormorant = localFont({
  src: [
    { path: "../../../../../public/fonts/cormorant-garamond/500-normal.woff2", weight: "500", style: "normal" },
    { path: "../../../../../public/fonts/cormorant-garamond/600-normal.woff2", weight: "600", style: "normal" },
    { path: "../../../../../public/fonts/cormorant-garamond/700-normal.woff2", weight: "700", style: "normal" },
  ],
  display: "swap",
});

const outfit = localFont({
  src: [
    { path: "../../../../../public/fonts/outfit/400-normal.woff2", weight: "400", style: "normal" },
    { path: "../../../../../public/fonts/outfit/500-normal.woff2", weight: "500", style: "normal" },
    { path: "../../../../../public/fonts/outfit/600-normal.woff2", weight: "600", style: "normal" },
  ],
  display: "swap",
});

function slugAtivo(value: string | null | undefined): TemaSlugEstetica {
  return value && isTemaEsteticaSlug(value) ? value : "rosa-quartzo";
}

export function TemaEstetica(props: TenantPublicPageProps) {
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
    temaSlug,
  } = props;

  const copy = copyOnepageEstetica(unidadeNicho, unidadeSubSegmento);
  const v = vocabDe(unidadeNicho, unidadeSubSegmento);
  const heroPhotos = resolveHeroPhotos(fotosHero, fotoCapa);
  const redes = resolverRedesSociaisPublicas({
    instagram,
    facebook,
    tiktok,
    youtube,
    siteUrl,
  });
  const instagramUrl = redes.find((rede) => rede.tipo === "instagram")?.url ?? null;
  const enderecoExibicao = enderecoFormatado ?? endereco;
  const temEndereco = mostrarEndereco && Boolean(enderecoExibicao || (latitude && longitude));
  const temContato =
    temEndereco ||
    (mostrarTelefone && Boolean(telefone)) ||
    Boolean(horarioFuncionamento) ||
    (mostrarRedesSociais && redes.length > 0);
  const subtitle = heroSubtitleEstetica(
    fraseManifesto,
    unidadeNicho,
    unidadeSubSegmento,
  );
  const eyebrow = eyebrowPublico(
    unidadeNicho,
    unidadeSubSegmento,
    v.dashboardTitulo,
  );

  return (
    <div
      className={`${outfit.className} ${styles.root}`}
      data-tema={slugAtivo(temaSlug)}
      style={{ ["--est-serif" as string]: cormorant.style.fontFamily }}
    >
      <EsteticaHeader
        nome={nome}
        logo={logo}
        loginPath={loginPath}
        mostrarServicos={mostrarServicos}
        mostrarProfissionais={mostrarProfissionais}
        temPortfolio={(portfolioItens?.length ?? 0) > 0}
        temContato={temContato}
        nicho={unidadeNicho}
        subSegmento={unidadeSubSegmento}
      />
      <EsteticaHero
        nome={nome}
        subtitle={subtitle}
        eyebrow={eyebrow}
        foto={heroPhotos[0] ?? fotoCapa ?? null}
        loginPath={loginPath}
        instagramUrl={mostrarRedesSociais ? instagramUrl : null}
        nicho={unidadeNicho}
        subSegmento={unidadeSubSegmento}
      />

      {mostrarServicos ? (
        <EsteticaServicos
          servicos={servicos}
          nicho={unidadeNicho}
          subSegmento={unidadeSubSegmento}
        />
      ) : null}

      {mostrarProfissionais ? (
        <EsteticaEquipe
          profissionais={profissionais}
          nicho={unidadeNicho}
          subSegmento={unidadeSubSegmento}
        />
      ) : null}

      {sobre.trim() ? (
        <section id="sobre" className={`${styles.section} ${styles.sectionAlt}`} aria-label="Sobre">
          <div className={styles.sectionInner}>
            <p className={styles.sectionLabel}>Sobre</p>
            <h2 className={styles.sectionTitle}>{nome}</h2>
            <p className={styles.sobreTexto}>{sobre}</p>
          </div>
        </section>
      ) : null}

      <PortfolioTrabalhosSecao
        itens={portfolioItens}
        mostrarProfissional={profissionais.length > 1}
      />

      {mostrarAvaliacoes ? (
        <EsteticaAvaliacoes
          avaliacoes={avaliacoes}
          nicho={unidadeNicho}
          subSegmento={unidadeSubSegmento}
        />
      ) : null}

      <EsteticaPacotes
        planos={planos}
        telefone={telefone}
        nicho={unidadeNicho}
        subSegmento={unidadeSubSegmento}
      />

      <EsteticaProdutos produtos={produtos} />

      <StoreFaqGaleriaSections
        faqs={faqs}
        galeria={galeriaFotos.length ? galeriaFotos : undefined}
      />

      {temContato ? (
        <EsteticaContato
          nome={nome}
          endereco={temEndereco ? enderecoExibicao : null}
          horario={horarioFuncionamento}
          telefone={mostrarTelefone ? telefone : null}
          latitude={mostrarEndereco ? latitude : null}
          longitude={mostrarEndereco ? longitude : null}
          redes={mostrarRedesSociais ? redes : []}
          instagramUrl={mostrarRedesSociais ? instagramUrl : null}
          nicho={unidadeNicho}
          subSegmento={unidadeSubSegmento}
        />
      ) : null}

      <EsteticaFooter nome={nome} copyFooter={copy.footer} />
    </div>
  );
}
