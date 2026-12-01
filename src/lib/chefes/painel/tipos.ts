/** Tipos dos chefes no painel (módulo puro, vai para o cliente). */

export type PlanoAviso = {
  id: string;
  nome: string;
  descricao: string;
  preco: number;
  precoOriginal: number;
};

/**
 * Skills de rede social (ex.: legenda de Instagram no Portfólio) ficam fora do
 * painel da unidade por enquanto. O código fica; ligar aqui quando voltar.
 */
export const SKILLS_REDES_NO_PAINEL = false;

export type AcessoChefes = {
  /** "real": dados da unidade. "exemplo": sem plano, mostra exemplo + aviso. */
  modo: "real" | "exemplo";
  /** Pode tocar para gerar (modelo/Google): plano liberado (ou SUPER_ADMIN). Roda na chave da Vellum IA. */
  podeGerar: boolean;
  /** Planos que liberam os chefes (só no modo exemplo). */
  planos: PlanoAviso[];
};

export type RespostaGerar<T> = { ok: true; dados: T } | { ok: false; erro: string };
