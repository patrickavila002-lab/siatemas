/** Conta do Conselho (founder-cfo) para um serviço. Módulo puro. */
export type CustoServico = { custoTempo: number; minimo: number; sugerido: number };

/** custo do tempo = custo da hora × duração; mínimo = custo ÷ (1 − comissão); sugestão em R$ 5 acima. */
export function custoDoServico(custoHora: number, duracaoMin: number, comissaoPct: number): CustoServico {
  const custoTempo = Math.round(custoHora * (duracaoMin / 60) * 100) / 100;
  const minimo = Math.round((custoTempo / (1 - comissaoPct / 100)) * 100) / 100;
  return { custoTempo, minimo, sugerido: Math.ceil(minimo / 5) * 5 };
}
