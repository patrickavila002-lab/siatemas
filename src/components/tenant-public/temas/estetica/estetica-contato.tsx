"use client";

import { SOCIAL_ICONS } from "@/components/tenant-public/social-icons";
import type { AvaliacaoPublica } from "@/components/tenant-public/types";
import { copyOnepageEstetica } from "@/lib/estetica-onepage";
import { formatarData } from "@/lib/format";
import type { RedeSocialPublica } from "@/lib/redes-sociais";
import dynamic from "next/dynamic";
import styles from "./tema-estetica.module.css";

const LeafletMapLazy = dynamic(
  () =>
    import("@/components/maps/leaflet-map").then((module) => ({
      default: module.LeafletMapView,
    })),
  { ssr: false },
);

export function EsteticaAvaliacoes({
  avaliacoes,
  nicho,
  subSegmento,
}: {
  avaliacoes: AvaliacaoPublica[];
  nicho: string | null | undefined;
  subSegmento: string | null | undefined;
}) {
  const copy = copyOnepageEstetica(nicho, subSegmento);

  return (
    <section
      id="avaliacoes"
      className={`${styles.section} ${styles.sectionAlt}`}
      aria-label={copy.avaliacoesTitulo}
    >
      <div className={styles.sectionInner}>
        <p className={styles.sectionLabel}>Depoimentos</p>
        <h2 className={styles.sectionTitle}>{copy.avaliacoesTitulo}</h2>
        {avaliacoes.length === 0 ? (
          <p className={styles.empty}>{copy.avaliacoesVazio}</p>
        ) : (
          <div className={styles.avaliacaoGrid}>
            {avaliacoes.slice(0, 6).map((avaliacao) => (
              <article key={avaliacao.id} className={styles.avaliacaoCard}>
                <p className={styles.estrelas} aria-label={`${avaliacao.nota} de 5`}>
                  {"★".repeat(avaliacao.nota)}
                  {"☆".repeat(Math.max(0, 5 - avaliacao.nota))}
                </p>
                <p className={styles.avaliacaoTexto}>{avaliacao.comentario}</p>
                <p className={styles.avaliacaoAutor}>{avaliacao.autorNome}</p>
                <p className={styles.avaliacaoData}>{formatarData(avaliacao.criadaEm)}</p>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function EsteticaContato({
  nome,
  endereco,
  horario,
  telefone,
  latitude,
  longitude,
  redes,
  instagramUrl,
  nicho,
  subSegmento,
}: {
  nome: string;
  endereco: string | null;
  horario: string | null;
  telefone: string | null;
  latitude: number | null;
  longitude: number | null;
  redes: RedeSocialPublica[];
  instagramUrl: string | null;
  nicho: string | null | undefined;
  subSegmento: string | null | undefined;
}) {
  const copy = copyOnepageEstetica(nicho, subSegmento);
  const temMapa = latitude !== null && longitude !== null;
  const mapsUrl = temMapa
    ? `https://www.google.com/maps?q=${latitude},${longitude}`
    : null;
  const instagram = redes.find((rede) => rede.tipo === "instagram") ?? null;
  const outrasRedes = redes.filter((rede) => rede.tipo !== "instagram");

  return (
    <section id="contato" className={styles.contato} aria-label="Contato">
      <div className={styles.sectionInner}>
        <p className={styles.sectionLabel}>Visite</p>
        <h2 className={styles.sectionTitle}>{copy.localizacaoTitulo}</h2>
        <p className={styles.sectionLead}>{copy.localizacaoSubtitulo}</p>

        <div className={styles.contatoGrid}>
          <div className={styles.contatoCard}>
            {endereco ? (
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
            ) : null}
            {horario ? (
              <div>
                <p className={styles.contatoLabel}>Horário</p>
                <p className={styles.contatoTexto}>{horario}</p>
              </div>
            ) : null}
            {telefone ? (
              <div>
                <p className={styles.contatoLabel}>Telefone</p>
                <a href={`tel:${telefone}`} className={styles.contatoLink}>
                  {telefone}
                </a>
              </div>
            ) : null}
          </div>

          {(instagram || instagramUrl) ? (
            <a
              href={instagram?.url ?? instagramUrl ?? "#"}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.instagramCard}
            >
              <span className={styles.instagramIcon} aria-hidden>
                {SOCIAL_ICONS.instagram({ className: styles.socialSvg })}
              </span>
              <span>
                <span className={styles.instagramLabel}>{copy.instagramCta}</span>
                <span className={styles.instagramNome}>{nome}</span>
              </span>
            </a>
          ) : null}
        </div>

        {outrasRedes.length > 0 ? (
          <div className={styles.socialRow}>
            {outrasRedes.map((rede) => {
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
    </section>
  );
}
