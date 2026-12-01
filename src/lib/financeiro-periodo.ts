export type FiltroPeriodoTipo = "mes-atual" | "mes-anterior" | "custom";

export type FiltroPeriodo =
  | { tipo: "mes-atual" }
  | { tipo: "mes-anterior" }
  | { tipo: "custom"; inicio: string; fim: string };

export type PeriodoRange = {
  inicio: Date;
  fim: Date;
  label: string;
};

const MESES_CURTOS = [
  "Jan",
  "Fev",
  "Mar",
  "Abr",
  "Mai",
  "Jun",
  "Jul",
  "Ago",
  "Set",
  "Out",
  "Nov",
  "Dez",
];

export function formatarMesAnoCurto(year: number, month: number) {
  return `${MESES_CURTOS[month - 1]}/${String(year).slice(-2)}`;
}

export function startOfMonth(year: number, month: number) {
  return new Date(year, month - 1, 1, 0, 0, 0, 0);
}

export function endOfMonth(year: number, month: number) {
  return new Date(year, month, 0, 23, 59, 59, 999);
}

function startOfMonthInternal(year: number, month: number) {
  return startOfMonth(year, month);
}

function endOfMonthInternal(year: number, month: number) {
  return endOfMonth(year, month);
}

export function getMesAtualRange(reference = new Date()): PeriodoRange {
  const year = reference.getFullYear();
  const month = reference.getMonth() + 1;

  return {
    inicio: startOfMonthInternal(year, month),
    fim: endOfMonthInternal(year, month),
    label: formatarMesAnoCurto(year, month),
  };
}

export function getMesAnteriorRange(reference = new Date()): PeriodoRange {
  const date = new Date(reference.getFullYear(), reference.getMonth() - 1, 1);
  const year = date.getFullYear();
  const month = date.getMonth() + 1;

  return {
    inicio: startOfMonthInternal(year, month),
    fim: endOfMonthInternal(year, month),
    label: formatarMesAnoCurto(year, month),
  };
}

export function getPeriodoAnteriorEquivalente(periodo: PeriodoRange): PeriodoRange {
  const duracaoMs = periodo.fim.getTime() - periodo.inicio.getTime();
  const fim = new Date(periodo.inicio.getTime() - 1);
  const inicio = new Date(fim.getTime() - duracaoMs);

  return {
    inicio,
    fim,
    label: "período anterior",
  };
}

export function resolveFiltroPeriodo(filtro: FiltroPeriodo): PeriodoRange {
  if (filtro.tipo === "mes-atual") {
    return getMesAtualRange();
  }

  if (filtro.tipo === "mes-anterior") {
    return getMesAnteriorRange();
  }

  const [anoInicio, mesInicio, diaInicio] = filtro.inicio.split("-").map(Number);
  const [anoFim, mesFim, diaFim] = filtro.fim.split("-").map(Number);

  return {
    inicio: new Date(anoInicio, mesInicio - 1, diaInicio, 0, 0, 0, 0),
    fim: new Date(anoFim, mesFim - 1, diaFim, 23, 59, 59, 999),
    label: `${filtro.inicio} — ${filtro.fim}`,
  };
}

export function getUltimosMeses(quantidade: number, reference = new Date()) {
  const meses: Array<{ year: number; month: number; label: string }> = [];

  for (let offset = quantidade - 1; offset >= 0; offset--) {
    const date = new Date(reference.getFullYear(), reference.getMonth() - offset, 1);
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    meses.push({ year, month, label: formatarMesAnoCurto(year, month) });
  }

  return meses;
}

export function calcularVariacaoPercentual(atual: number, anterior: number) {
  // Sem base de comparação: não inventa variação.
  if (anterior === 0) {
    return { texto: "Primeiro mês", positivo: true };
  }

  const variacao = ((atual - anterior) / anterior) * 100;
  const sinal = variacao >= 0 ? "+" : "";
  return {
    texto: `${sinal}${variacao.toFixed(0)}% vs período anterior`,
    positivo: variacao >= 0,
  };
}
