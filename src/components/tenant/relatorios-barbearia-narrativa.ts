import type { ClientesAnalise } from "@/lib/relatorios/barbearia-clientes-analise";
import { vocabDe } from "@/lib/nicho-vocabulario";
import type {
  PlanosAnalise,
  ProdutosAnalise,
} from "@/lib/relatorios/barbearia-produtos-planos-analise";

type Metricas = {
  totalAgendamentos: number;
  compareceu: number;
  cancelados: number;
  absenteismo: string;
  receitaTotal: number;
  ticketMedio: number;
  novosClientes: number;
  totalClientes: number;
  totalAvaliacoes: number;
  notaMedia: string | null;
};

export type RelatorioNarrativaInput = {
  nicho?: string | null;
  metricas: Metricas;
  servicosRanking: Array<{ nome: string; total: number; receita: number }>;
  produtividadeProfissionais: Array<{
    nome: string;
    atendimentos: number;
    receita: number;
  }>;
  clientesAnalise: ClientesAnalise;
  produtosAnalise: ProdutosAnalise;
  planosAnalise: PlanosAnalise;
  evolucaoMensal: Array<{ mes: string; agendamentos: number; receita: number }>;
};

export type FechamentoItem = {
  label: string;
  value: string;
  tone?: "neutral" | "accent" | "success" | "danger" | "warning";
  isFallback?: boolean;
};

function copyNegocio(data: RelatorioNarrativaInput) {
  const v = vocabDe(data.nicho);
  const possessivoCap =
    v.negocioPossessivo.charAt(0).toUpperCase() + v.negocioPossessivo.slice(1);
  return { v, possessivoCap };
}

export type BriefingPlataforma = {
  paragraphs: string[];
  chips: string[];
};

export type ClienteDestaqueTag =
  | "Maior gasto"
  | "Maior frequência"
  | "Cliente recorrente"
  | "Alta frequência";

export type ClienteDestaque = {
  nome: string;
  totalGasto: number;
  totalVisitas: number;
  ticketMedio: number;
  ultimaVisita: string;
  tags: ClienteDestaqueTag[];
};

function formatMoeda(v: number) {
  return `R$ ${v.toFixed(2).replace(".", ",")}`;
}

function plural(n: number, singular: string, pluralForm: string) {
  return n === 1 ? singular : pluralForm;
}

function formatDataCurta(iso: string) {
  const d = new Date(iso + "T12:00:00");
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("pt-BR");
}

export function formatPeriodo(dataInicio: string, dataFim: string) {
  return `${formatDataCurta(dataInicio)} → ${formatDataCurta(dataFim)}`;
}

export function buildSaudacao(): string {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return "Bom dia.";
  if (hour >= 12 && hour < 18) return "Boa tarde.";
  if (hour >= 18 && hour < 24) return "Boa noite.";
  return "Boa madrugada.";
}

export function buildHeroResumoPeriodo(
  dataInicio: string,
  dataFim: string,
  negocioNome?: string | null,
): string {
  const entre = `entre ${formatDataCurta(dataInicio)} e ${formatDataCurta(dataFim)}`;
  if (negocioNome?.trim()) {
    return `Este é o resumo da ${negocioNome.trim()} ${entre}.`;
  }
  return `Este é o resumo do seu negócio ${entre}.`;
}

export function buildHeroFraseExecutiva(data: RelatorioNarrativaInput): string {
  const m = data.metricas;
  if (m.compareceu === 0 && m.receitaTotal === 0) {
    return "Nenhuma receita foi registrada no período selecionado.";
  }
  const { possessivoCap } = copyNegocio(data);
  return `${possessivoCap} movimentou ${formatMoeda(m.receitaTotal)} no período selecionado.`;
}

function formatPeriodoEntre(dataInicio: string, dataFim: string) {
  return `Entre ${formatDataCurta(dataInicio)} e ${formatDataCurta(dataFim)}`;
}

function receitaConcentrada(data: RelatorioNarrativaInput): boolean {
  if (data.metricas.receitaTotal <= 0 || data.servicosRanking.length < 2) {
    return false;
  }
  const porReceita = [...data.servicosRanking].sort((a, b) => b.receita - a.receita);
  const topShare =
    (porReceita[0].receita / data.metricas.receitaTotal) * 100;
  return topShare >= 55;
}

function historicoCurto(data: RelatorioNarrativaInput) {
  return data.evolucaoMensal.length < 3;
}

export function buildHeroHeadline(
  dataInicio: string,
  dataFim: string,
  data: RelatorioNarrativaInput,
): string {
  const m = data.metricas;
  const base = formatPeriodoEntre(dataInicio, dataFim);
  if (m.compareceu === 0 && m.receitaTotal === 0) {
    return `${base}, não houve atendimentos com receita registrada.`;
  }
  const { v } = copyNegocio(data);
  return `${base}, ${v.negocioPossessivo} faturou ${formatMoeda(m.receitaTotal)} em ${m.compareceu} ${plural(m.compareceu, "atendimento realizado", "atendimentos realizados")}.`;
}

export function buildHeroInterpretacao(data: RelatorioNarrativaInput): string {
  const m = data.metricas;
  const c = data.clientesAnalise.resumo;
  const abs = Number.parseFloat(m.absenteismo);

  if (m.compareceu === 0 && m.receitaTotal === 0) {
    return "O período ainda não registrou movimentação — vale acompanhar quando os primeiros atendimentos entrarem.";
  }

  if (historicoCurto(data)) {
    if (receitaConcentrada(data)) {
      return "A operação está ativa, com receita concentrada em poucos serviços.";
    }
    return "Ainda há pouco histórico, mas a Vellum IA já começou a mapear sua operação.";
  }

  if (c.clientesPerdidos > 0) {
    return `A operação gerou receita, mas ${c.clientesPerdidos} ${plural(c.clientesPerdidos, "cliente saiu", "clientes saíram")} da base — merece atenção imediata.`;
  }

  if (m.cancelados > 0 && abs >= 10) {
    return `Há cancelamentos e absenteísmo de ${m.absenteismo}% no período — vale revisar confirmações e ocupação da agenda.`;
  }

  if (receitaConcentrada(data)) {
    return "A operação está saudável, mas ainda concentrada em poucos serviços.";
  }

  if (data.servicosRanking.length >= 3) {
    return "A receita está distribuída entre vários serviços — sinal de operação diversificada no período.";
  }

  if (c.clientesRecorrentes > 0 && m.novosClientes > 0) {
    return "Clientes recorrentes e novos convivem no período — a base está se movimentando de forma equilibrada.";
  }

  if (m.notaMedia && Number.parseFloat(m.notaMedia) >= 4.5) {
    return "O atendimento mantém boa percepção dos clientes, com nota média elevada no período.";
  }

  // Sem achado concreto: nada de frase genérica.
  return "";
}

export function buildBriefingPlataforma(
  data: RelatorioNarrativaInput,
  dataInicio?: string,
  dataFim?: string,
): BriefingPlataforma {
  const m = data.metricas;
  const c = data.clientesAnalise.resumo;
  const paragraphs: string[] = [];
  const chips: string[] = [];

  const periodoLabel =
    dataInicio && dataFim
      ? `entre ${formatDataCurta(dataInicio)} e ${formatDataCurta(dataFim)}`
      : "no período selecionado";

  const { possessivoCap } = copyNegocio(data);
  paragraphs.push(
    `${possessivoCap} faturou ${formatMoeda(m.receitaTotal)} ${periodoLabel}, com ${m.compareceu} ${plural(m.compareceu, "atendimento realizado", "atendimentos realizados")}.`,
  );

  if (data.servicosRanking.length === 0) {
    paragraphs.push(
      "Ainda não há serviços com movimentação registrada neste recorte — os primeiros atendimentos vão definir o perfil da operação.",
    );
  } else if (receitaConcentrada(data)) {
    const top = [...data.servicosRanking].sort((a, b) => b.receita - a.receita)[0];
    paragraphs.push(
      `O faturamento ainda está concentrado em poucos serviços${top ? `, com destaque para ${top.nome}` : ""}, o que indica uma operação em fase inicial de leitura.`,
    );
    chips.push("Receita concentrada");
  } else if (data.servicosRanking.length >= 2) {
    paragraphs.push(
      "A receita se distribui entre diferentes serviços — a operação já mostra variedade no que gera faturamento.",
    );
    chips.push("Mix diversificado");
  }

  if (c.clientesAtendidosNoPeriodo === 0) {
    paragraphs.push("Nenhum cliente foi atendido no período selecionado.");
  } else if (c.clientesRecorrentes > 0 && c.clientesNovosNoPeriodo > 0) {
    paragraphs.push(
      `A base mistura ${c.clientesRecorrentes} ${plural(c.clientesRecorrentes, "cliente recorrente", "clientes recorrentes")} e ${c.clientesNovosNoPeriodo} ${plural(c.clientesNovosNoPeriodo, "novo", "novos")} no período.`,
    );
    chips.push("Base em movimento");
  } else if (c.clientesRecorrentes > 0) {
    paragraphs.push("A base de clientes permanece estável, com recorrência no período.");
    chips.push("Base estável");
  } else if (c.clientesNovosNoPeriodo > 0) {
    paragraphs.push(
      `${c.clientesNovosNoPeriodo} ${plural(c.clientesNovosNoPeriodo, "cliente novo foi atendido", "clientes novos foram atendidos")} — a captação apareceu neste recorte.`,
    );
    chips.push("Novos clientes");
  } else {
    paragraphs.push("A base de clientes permanece estável no período analisado.");
    chips.push("Base estável");
  }

  if (m.notaMedia && m.totalAvaliacoes > 0) {
    const nota = Number.parseFloat(m.notaMedia);
    if (c.clientesPerdidos === 0) {
      paragraphs.push(
        `A nota média ficou em ${m.notaMedia}/5 e não há sinais relevantes de perda de clientes neste período.`,
      );
    } else {
      paragraphs.push(`A nota média ficou em ${m.notaMedia}/5.`);
    }
    if (nota >= 4.8) chips.push("Nota máxima");
    else if (nota >= 4) chips.push("Boa avaliação");
  } else if (m.totalAvaliacoes === 0) {
    if (c.clientesPerdidos === 0 && c.clientesAtendidosNoPeriodo > 0) {
      paragraphs.push(
        "Ainda não há avaliações registradas neste período e não há sinais relevantes de perda de clientes.",
      );
    } else {
      paragraphs.push("Ainda não há avaliações registradas neste período.");
    }
  } else if (c.clientesPerdidos === 0 && c.clientesAtendidosNoPeriodo > 0) {
    paragraphs.push(
      "Não há sinais relevantes de perda de clientes neste período.",
    );
  }

  if (historicoCurto(data)) {
    chips.push("Pouco histórico ainda");
  }

  if (m.receitaTotal > 0) {
    chips.unshift("Receita registrada");
  }

  const uniqueChips = [...new Set(chips)].slice(0, 5);
  return { paragraphs, chips: uniqueChips };
}

/** @deprecated Use buildBriefingPlataforma — mantido para compatibilidade interna */
export function buildResumoPeriodo(data: RelatorioNarrativaInput): string[] {
  return buildBriefingPlataforma(data).paragraphs;
}

export function buildEquipeInterpretacao(data: RelatorioNarrativaInput): string | null {
  const profs = data.produtividadeProfissionais.filter((p) => p.atendimentos > 0);
  if (profs.length === 0) return null;

  if (profs.length === 1) {
    const p = profs[0];
    const ticket = p.atendimentos > 0 ? p.receita / p.atendimentos : 0;
    return `${p.nome} concentrou os atendimentos do período, com ticket médio de ${formatMoeda(ticket)}.`;
  }

  const nomes = profs.slice(0, 2).map((p) => p.nome);
  const tickets = profs.map((p) =>
    p.atendimentos > 0 ? p.receita / p.atendimentos : 0,
  );
  const maxTicket = Math.max(...tickets);
  const minTicket = Math.min(...tickets.filter((t) => t > 0));
  const ticketDiferente =
    maxTicket > 0 && minTicket > 0 && Math.abs(maxTicket - minTicket) > 1;

  if (ticketDiferente) {
    return `${nomes.join(" e ")} movimentaram a operação no período, com ticket médio diferente entre eles.`;
  }

  return `${nomes.join(" e ")}${profs.length > 2 ? " e outros" : ""} movimentaram a operação no período.`;
}

export type ProfissionalDestaque = {
  maiorReceita: string | null;
  maiorTicket: string | null;
};

export function buildProfissionalDestaques(
  profs: RelatorioNarrativaInput["produtividadeProfissionais"],
): ProfissionalDestaque {
  const ativos = profs.filter((p) => p.atendimentos > 0);
  if (ativos.length === 0) {
    return { maiorReceita: null, maiorTicket: null };
  }

  const maxReceita = Math.max(...ativos.map((p) => p.receita));
  const receitaLideres = ativos.filter((p) => p.receita === maxReceita && maxReceita > 0);

  const tickets = ativos.map((p) => ({
    nome: p.nome,
    ticket: p.atendimentos > 0 ? p.receita / p.atendimentos : 0,
  }));
  const maxTicket = Math.max(...tickets.map((t) => t.ticket));
  const ticketLideres = tickets.filter((t) => t.ticket === maxTicket && maxTicket > 0);

  const maiorReceita =
    receitaLideres.length === 1 ? receitaLideres[0].nome : null;
  const maiorTicket =
    ticketLideres.length === 1 &&
    ticketLideres[0].nome !== maiorReceita &&
    maxTicket > 0
      ? ticketLideres[0].nome
      : ticketLideres.length === 1 && !maiorReceita
        ? ticketLideres[0].nome
        : null;

  return { maiorReceita, maiorTicket };
}

function clienteKey(c: { nome: string; ultimaVisita: string }) {
  return `${c.nome}::${c.ultimaVisita}`;
}

export function buildClientesDestaque(
  clientesAnalise: ClientesAnalise,
): { merged: boolean; clientes: ClienteDestaque[] } {
  const topFreq = clientesAnalise.topFrequencia.slice(0, 6);
  const topGasto = clientesAnalise.topGasto.slice(0, 6);

  if (topFreq.length === 0 && topGasto.length === 0) {
    return { merged: false, clientes: [] };
  }

  const gastoKeys = new Set(topGasto.map(clienteKey));
  const overlap = topFreq.filter((c) => gastoKeys.has(clienteKey(c))).length;
  const merged =
    topFreq.length > 0 &&
    topGasto.length > 0 &&
    overlap >= Math.min(topFreq.length, topGasto.length, 3);

  const map = new Map<string, ClienteDestaque>();

  const upsert = (
    c: {
      nome: string;
      totalGasto: number;
      totalVisitas: number;
      ticketMedio: number;
      ultimaVisita: string;
    },
    tag: ClienteDestaqueTag,
  ) => {
    const key = clienteKey(c);
    const existing = map.get(key);
    if (existing) {
      if (!existing.tags.includes(tag)) existing.tags.push(tag);
      return;
    }
    map.set(key, {
      nome: c.nome,
      totalGasto: c.totalGasto,
      totalVisitas: c.totalVisitas,
      ticketMedio: c.ticketMedio,
      ultimaVisita: c.ultimaVisita,
      tags: [tag],
    });
  };

  topGasto.forEach((c, i) => {
    upsert(c, i === 0 ? "Maior gasto" : "Cliente recorrente");
  });
  topFreq.forEach((c, i) => {
    const tag: ClienteDestaqueTag =
      i === 0 ? "Maior frequência" : c.totalVisitas >= 3 ? "Alta frequência" : "Cliente recorrente";
    upsert(c, tag);
  });

  const clientes = [...map.values()].slice(0, 6);
  return { merged, clientes };
}

export function buildFechamentoNarrativa(data: RelatorioNarrativaInput): string {
  const m = data.metricas;
  const topServico = [...data.servicosRanking].sort((a, b) => b.receita - a.receita)[0];
  const topProf = [...data.produtividadeProfissionais].sort(
    (a, b) => b.receita - a.receita,
  )[0];
  const topCliente =
    data.clientesAnalise.topGasto[0] ?? data.clientesAnalise.topFrequencia[0];

  if (m.compareceu === 0 && m.receitaTotal === 0) {
    const { v } = copyNegocio(data);
    return `Neste período, ${v.negocioPossessivo} ainda não registrou atendimentos com receita — o relatório ficará mais rico assim que a operação ganhar volume.`;
  }

  const { v } = copyNegocio(data);
  const partes = [
    `Neste período, ${v.negocioPossessivo} faturou ${formatMoeda(m.receitaTotal)}`,
  ];

  if (topProf) {
    partes.push(`teve ${topProf.nome} como profissional destaque`);
  }

  if (topCliente) {
    partes.push(`e ${topCliente.nome} como cliente destaque`);
  } else if (topServico) {
    partes.push(`com ${topServico.nome} entre os serviços de maior impacto`);
  }

  return `${partes.join(", ")}.`;
}

function buildPontoAtencao(data: RelatorioNarrativaInput): FechamentoItem {
  const m = data.metricas;
  const c = data.clientesAnalise.resumo;
  const abs = Number.parseFloat(m.absenteismo);

  if (c.clientesPerdidos > 0) {
    return {
      label: "Ponto de atenção",
      value: `${c.clientesPerdidos} ${plural(c.clientesPerdidos, "cliente perdido", "clientes perdidos")} na base`,
      tone: "danger",
    };
  }

  if (c.clientesEmRisco > 0) {
    return {
      label: "Ponto de atenção",
      value: `${c.clientesEmRisco} ${plural(c.clientesEmRisco, "cliente em risco", "clientes em risco")} de churn`,
      tone: "warning",
    };
  }

  if (m.cancelados > 0) {
    return {
      label: "Ponto de atenção",
      value: `${m.cancelados} ${plural(m.cancelados, "cancelamento", "cancelamentos")} no período`,
      tone: "danger",
    };
  }

  if (abs >= 10) {
    return {
      label: "Ponto de atenção",
      value: `Absenteísmo de ${m.absenteismo}%`,
      tone: abs >= 20 ? "danger" : "warning",
    };
  }

  return {
    label: "Ponto de atenção",
    value: "Nenhum alerta crítico identificado no período",
    tone: "success",
    isFallback: true,
  };
}

function buildProximaOportunidade(data: RelatorioNarrativaInput): FechamentoItem {
  const m = data.metricas;
  const p = data.produtosAnalise;
  const c = data.clientesAnalise.resumo;

  if (p.receitaProdutos === 0 && p.totalVendas === 0) {
    return {
      label: "Próxima oportunidade",
      value: "Ativar vendas de produtos para diversificar receita",
      tone: "accent",
    };
  }

  if (c.clientesEmRisco > 0) {
    return {
      label: "Próxima oportunidade",
      value: `Reengajar ${c.clientesEmRisco} ${plural(c.clientesEmRisco, "cliente", "clientes")} em risco`,
      tone: "accent",
    };
  }

  if (data.planosAnalise.totalAssinaturasAtivas === 0) {
    return {
      label: "Próxima oportunidade",
      value: "Explorar planos de assinatura para receita recorrente",
      tone: "accent",
    };
  }

  if (m.novosClientes === 0 && m.compareceu > 0) {
    return {
      label: "Próxima oportunidade",
      value: "Ampliar captação de novos clientes no período",
      tone: "accent",
    };
  }

  const topProf = data.produtividadeProfissionais[0];
  if (
    data.produtividadeProfissionais.length > 1 &&
    topProf &&
    m.receitaTotal > 0
  ) {
    const pctTop = ((topProf.receita / m.receitaTotal) * 100).toFixed(0);
    if (Number(pctTop) > 70) {
      return {
        label: "Próxima oportunidade",
        value: "Distribuir demanda entre mais profissionais da equipe",
        tone: "accent",
      };
    }
  }

  return {
    label: "Próxima oportunidade",
    value: "Manter o ritmo e aprofundar a retenção de clientes recorrentes",
    tone: "accent",
    isFallback: true,
  };
}

export function buildFechamentoExecutivo(
  data: RelatorioNarrativaInput,
): FechamentoItem[] {
  const topServico = [...data.servicosRanking].sort((a, b) => b.receita - a.receita)[0];
  const topProf = [...data.produtividadeProfissionais].sort(
    (a, b) => b.receita - a.receita,
  )[0];
  const topCliente =
    data.clientesAnalise.topGasto[0] ?? data.clientesAnalise.topFrequencia[0];

  return [
    {
      label: "Receita do período",
      value: formatMoeda(data.metricas.receitaTotal),
      tone: "accent",
    },
    {
      label: "Serviço destaque",
      value: topServico?.nome ?? "Sem serviços registrados no período",
      isFallback: !topServico,
    },
    {
      label: "Profissional destaque",
      value: topProf?.nome ?? "Sem atendimentos registrados no período",
      isFallback: !topProf,
    },
    {
      label: "Cliente destaque",
      value: topCliente?.nome ?? "Sem clientes atendidos no período",
      isFallback: !topCliente,
    },
    buildPontoAtencao(data),
    buildProximaOportunidade(data),
  ];
}
