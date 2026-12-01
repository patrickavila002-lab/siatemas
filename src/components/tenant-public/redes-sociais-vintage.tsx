import { SOCIAL_ICONS } from "@/components/tenant-public/social-icons";
import type { RedeSocialPublica } from "@/lib/redes-sociais";
import styles from "@/components/tenant-public/redes-sociais-vintage.module.css";

type RedesSociaisVintageProps = {
  redes: RedeSocialPublica[];
  titleClassName: string;
  labelClassName: string;
};

export function RedesSociaisVintage({
  redes,
  titleClassName,
  labelClassName,
}: RedesSociaisVintageProps) {
  if (redes.length === 0) {
    return null;
  }

  return (
    <section className={styles.section} aria-label="Encontre-nos">
      <header className={styles.header}>
        <div className={styles.headerRule} aria-hidden />
        <h2 className={`${titleClassName} ${styles.title}`}>Encontre-nos</h2>
        <div className={styles.headerRule} aria-hidden />
      </header>
      <div className={styles.grid}>
        {redes.map((rede) => {
          const Icon = SOCIAL_ICONS[rede.tipo];

          return (
            <a
              key={rede.tipo}
              href={rede.url}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.link}
              aria-label={rede.label}
            >
              <span className={styles.iconBox}>
                <Icon className={styles.icon} />
              </span>
              <span className={`${labelClassName} ${styles.label}`}>
                {rede.label}
              </span>
            </a>
          );
        })}
      </div>
    </section>
  );
}
