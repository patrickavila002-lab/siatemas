"use client";

import { AgendarCta } from "@/components/store/agendar-cta";
import type { TenantPublicPageProps } from "@/components/tenant-public/types";
import { vocabDe } from "@/lib/nicho-vocabulario";
import { copyOnepageEstetica } from "@/lib/estetica-onepage";
import { isTemaEsteticaSlug } from "@/lib/tenant-site-themes";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import styles from "./tema-estetica.module.css";

function useScrolled() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return scrolled;
}

export function EsteticaHeader({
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
  const scrolled = useScrolled();
  const v = vocabDe(nicho ?? "ESTETICA", subSegmento);

  return (
    <header className={`${styles.header} ${scrolled ? styles.headerScrolled : ""}`}>
      <div className={styles.headerInner}>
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
        <nav className={styles.headerNav} aria-label="Seções">
          {mostrarServicos ? (
            <a href="#servicos">{v.servicos}</a>
          ) : null}
          {mostrarProfissionais ? (
            <a href="#profissionais">{v.nossosProfissionais}</a>
          ) : null}
          {temPortfolio ? <a href="#trabalhos">Trabalhos</a> : null}
          {temContato ? <a href="#contato">Contato</a> : null}
        </nav>
        <div className={styles.headerActions}>
          <Link href={loginPath} className={styles.headerLogin}>
            Entrar
          </Link>
          <AgendarCta loginPath={loginPath} className={styles.headerCta}>
            {v.ctaAgendarCurto}
          </AgendarCta>
        </div>
      </div>
    </header>
  );
}

export function EsteticaHero({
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
    <section className={styles.hero} aria-label="Capa">
      {foto ? (
        <div className={styles.heroMedia} aria-hidden>
          <Image
            src={foto}
            alt=""
            fill
            priority
            sizes="100vw"
            className={styles.heroImg}
          />
        </div>
      ) : (
        <div className={styles.heroWash} aria-hidden />
      )}
      <div className={styles.heroInner}>
        <p className={styles.heroEyebrow}>{eyebrow}</p>
        <h1 className={styles.heroTitle}>{nome}</h1>
        <p className={styles.heroSubtitle}>{subtitle}</p>
        <div className={styles.heroActions}>
          <AgendarCta loginPath={loginPath} className={styles.heroCta}>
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

export function EsteticaFooter({
  nome,
  copyFooter,
}: {
  nome: string;
  copyFooter: string;
}) {
  return (
    <footer className={styles.footer}>
      <p className={styles.footerBrand}>
        © <span suppressHydrationWarning>{new Date().getFullYear()}</span> {nome}
      </p>
      <p className={styles.footerMeta}>{copyFooter}</p>
      <Link
        href="https://seu-dominio.invalid"
        target="_blank"
        rel="noopener noreferrer"
        className={styles.footerPowered}
      >
        Powered by Vellum IA
      </Link>
    </footer>
  );
}

export function temaEsteticaAtivo(slug: string | null | undefined) {
  return slug && isTemaEsteticaSlug(slug) ? slug : "rosa-quartzo";
}

export type EsteticaPageProps = TenantPublicPageProps;
