import type { ReactNode } from "react";

/**
 * Realça cada aparição do nome do negócio dentro de um texto livre (o "sobre").
 * A cor vem do tema: quem chama passa a classe do seu CSS module.
 */
export function destacarNome(texto: string, nome: string, className: string): ReactNode {
  const alvo = nome.trim();
  if (!alvo) return texto;
  const partes = texto.split(alvo);
  if (partes.length === 1) return texto;

  return partes.map((parte, indice) => (
    <span key={`${indice}-${parte.slice(0, 12)}`}>
      {indice > 0 ? <span className={className}>{alvo}</span> : null}
      {parte}
    </span>
  ));
}
