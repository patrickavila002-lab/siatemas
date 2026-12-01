"use client";

import { ServicoExpandivel } from "@/components/store/servico-expandivel";
import {
  ProdutoHotspot,
  ProfissionalHotspot,
} from "@/components/store/store-hotspots";
import { ServicoIconInline } from "@/components/tenant-public/servico-icon-inline";
import type {
  PlanoPublico,
  ProdutoPublico,
  ProfissionalPublico,
  ServicoPublico,
} from "@/components/tenant-public/types";
import { agrupaServicosEstetica, copyOnepageEstetica } from "@/lib/estetica-onepage";
import { formatarDuracao, formatarMoeda } from "@/lib/format";
import { vocabDe } from "@/lib/nicho-vocabulario";
import { buildWhatsAppLink } from "@/lib/whatsapp";
import Image from "next/image";
import styles from "./tema-estetica.module.css";

export function EsteticaServicos({
  servicos,
  nicho,
  subSegmento,
}: {
  servicos: ServicoPublico[];
  nicho: string | null | undefined;
  subSegmento: string | null | undefined;
}) {
  const copy = copyOnepageEstetica(nicho, subSegmento);
  const grupos = agrupaServicosEstetica(servicos);

  return (
    <section id="servicos" className={styles.section} aria-label={copy.servicosTitulo}>
      <div className={styles.sectionInner}>
        <p className={styles.sectionLabel}>{copy.servicosTitulo}</p>
        <h2 className={styles.sectionTitle}>{copy.servicosTitulo}</h2>
        <p className={styles.sectionLead}>{copy.servicosSubtitulo}</p>
        {servicos.length === 0 ? (
          <p className={styles.empty}>{copy.servicosVazio}</p>
        ) : (
          grupos.map((grupo) => (
            <div key={grupo.categoria ?? "todos"} className={styles.grupo}>
              {grupo.categoria ? (
                <h3 className={styles.grupoTitulo}>{grupo.categoria}</h3>
              ) : null}
              <div className={styles.servicoGrid}>
                {grupo.itens.map((servico) => (
                  <ServicoExpandivel
                    key={servico.id}
                    servico={servico}
                    className={styles.servicoCard}
                    trigger={({ toggle }) => (
                      <button
                        type="button"
                        onClick={toggle}
                        className={styles.servicoTrigger}
                      >
                        <span className={styles.servicoIcon}>
                          <ServicoIconInline
                            iconeSlug={servico.iconeSlug}
                            imagemUrl={servico.imagemUrl}
                            nome={servico.nome}
                            size={28}
                          />
                        </span>
                        <span className={styles.servicoBody}>
                          <span className={styles.servicoNome}>{servico.nome}</span>
                          <span className={styles.servicoMeta}>
                            {formatarDuracao(servico.duracaoMinutos)}
                          </span>
                        </span>
                        <span className={styles.servicoPreco}>
                          {formatarMoeda(servico.preco)}
                        </span>
                      </button>
                    )}
                  />
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}

export function EsteticaEquipe({
  profissionais,
  nicho,
  subSegmento,
}: {
  profissionais: ProfissionalPublico[];
  nicho: string | null | undefined;
  subSegmento: string | null | undefined;
}) {
  const copy = copyOnepageEstetica(nicho, subSegmento);

  return (
    <section
      id="profissionais"
      className={`${styles.section} ${styles.sectionAlt}`}
      aria-label={copy.equipeTitulo}
    >
      <div className={styles.sectionInner}>
        <p className={styles.sectionLabel}>{copy.equipeTitulo}</p>
        <h2 className={styles.sectionTitle}>{copy.equipeTitulo}</h2>
        <p className={styles.sectionLead}>{copy.equipeSubtitulo}</p>
        {profissionais.length === 0 ? (
          <p className={styles.empty}>{copy.equipeVazio}</p>
        ) : (
          <div className={styles.equipeGrid} data-count={Math.min(profissionais.length, 4)}>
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
                      sizes="220px"
                      className={styles.equipeFotoImg}
                    />
                  ) : (
                    <span className={styles.equipeInicial}>
                      {profissional.nome.charAt(0).toUpperCase()}
                    </span>
                  )}
                </div>
                <h3 className={styles.equipeNome}>{profissional.nome}</h3>
                {profissional.especialidade ? (
                  <p className={styles.equipeEsp}>{profissional.especialidade}</p>
                ) : null}
              </ProfissionalHotspot>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function EsteticaPacotes({
  planos,
  telefone,
  nicho,
  subSegmento,
}: {
  planos: PlanoPublico[];
  telefone: string | null;
  nicho: string | null | undefined;
  subSegmento: string | null | undefined;
}) {
  if (planos.length === 0) return null;
  const copy = copyOnepageEstetica(nicho, subSegmento);
  const v = vocabDe(nicho, subSegmento);

  return (
    <section id="pacotes" className={styles.section} aria-label={copy.pacotesTitulo}>
      <div className={styles.sectionInner}>
        <p className={styles.sectionLabel}>{copy.pacotesTitulo}</p>
        <h2 className={styles.sectionTitle}>{copy.pacotesTitulo}</h2>
        <p className={styles.sectionLead}>{copy.pacotesSubtitulo}</p>
        <div className={styles.pacoteGrid}>
          {planos.map((plano) => {
            const mensagem = `Olá! Tenho interesse no pacote ${plano.nome} (${formatarMoeda(plano.preco)}).`;
            const href =
              telefone && telefone.trim()
                ? buildWhatsAppLink(telefone, mensagem)
                : null;
            return (
              <article key={plano.id} className={styles.pacoteCard}>
                <h3 className={styles.pacoteNome}>{plano.nome}</h3>
                {plano.descricao ? (
                  <p className={styles.pacoteDesc}>{plano.descricao}</p>
                ) : null}
                <p className={styles.pacotePreco}>{formatarMoeda(plano.preco)}</p>
                {plano.servicos.length > 0 ? (
                  <p className={styles.pacoteMeta}>
                    {plano.servicos.map((s) => s.nome).join(" · ")}
                  </p>
                ) : null}
                {href ? (
                  <a href={href} target="_blank" rel="noopener noreferrer" className={styles.pacoteCta}>
                    {v.ctaAgendarCurto}
                  </a>
                ) : null}
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function EsteticaProdutos({ produtos }: { produtos: ProdutoPublico[] }) {
  if (produtos.length === 0) return null;

  return (
    <section id="produtos" className={`${styles.section} ${styles.sectionAlt}`} aria-label="Produtos">
      <div className={styles.sectionInner}>
        <p className={styles.sectionLabel}>Produtos</p>
        <h2 className={styles.sectionTitle}>Cuidados para o dia a dia</h2>
        <div className={styles.produtoGrid}>
          {produtos.slice(0, 8).map((produto) => (
            <ProdutoHotspot key={produto.id} produto={produto} className={styles.produtoCard}>
              <div className={styles.produtoFoto}>
                {produto.foto ? (
                  <Image
                    src={produto.foto}
                    alt={produto.nome}
                    fill
                    sizes="200px"
                    className={styles.produtoFotoImg}
                  />
                ) : (
                  <span className={styles.produtoFallback} aria-hidden />
                )}
              </div>
              <h3 className={styles.produtoNome}>{produto.nome}</h3>
              <p className={styles.produtoPreco}>{formatarMoeda(produto.precoAtual)}</p>
            </ProdutoHotspot>
          ))}
        </div>
      </div>
    </section>
  );
}
