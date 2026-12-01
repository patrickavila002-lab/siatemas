"use client";

import type { ClientesAnalise } from "@/lib/relatorios/barbearia-clientes-analise";
import type {
  PlanosAnalise,
  ProdutosAnalise,
} from "@/lib/relatorios/barbearia-produtos-planos-analise";
import { escapeHtml } from "@/lib/html-escape";
import { vocabDe } from "@/lib/nicho-vocabulario";
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";

const AZUL_PLATAFORMA = "#667491";
const DARK = "#0B0D10";
const TEXT_PRIMARY = "#0F172A";
const TEXT_SECONDARY = "#334155";
const TEXT_TERTIARY = "#475569";
const TEXT_LABEL = "#64748B";
const BORDER_DEFAULT = "#CBD5E1";
const BORDER_SEPARATOR = "#E2E8F0";
const BG_SUBTLE = "#F8FAFC";

const TOTAL_PAGINAS = 10;

const STATUS_COLORS: Record<string, string> = {
  CONFIRMADO: "#22C55E",
  COMPARECEU: AZUL_PLATAFORMA,
  CANCELADO: "#EF4444",
  AGUARDANDO: "#D4A04E",
  FALTOU: "#F97316",
};

export interface RelatoriosBarbeariaData {
  negocio: string;
  nicho?: string | null;
  logoUrl: string | null;
  geradoPor: string;
  periodo: { de: string; ate: string };
  agendamentos: {
    id: string;
    data: string;
    clienteNome: string;
    profissionalNome: string;
    servicoNome: string;
    status: string;
    valorCobrado: number | null;
    pagamentoStatus: string | null;
  }[];
  clientesAnalise: ClientesAnalise;
  avaliacoesResumo: {
    total: number;
    notaMedia: number | null;
  };
  avaliacoesDetalhe: Array<{ nota: number; profissionalNome: string }>;
  periodoAnterior: {
    agendamentos: number;
    receita: number;
  };
  receitaServicos: number;
  produtosAnalise: ProdutosAnalise;
  planosAnalise: PlanosAnalise;
}

type ChartLine = { key: string; color: string; label: string };
type DonutItem = { label: string; value: number; color: string };
type BarItem = { label: string; value: number };

function formatarDataBR(iso: string): string {
  const d = new Date(iso.includes("T") ? iso : `${iso}T12:00:00`);
  return d.toLocaleDateString("pt-BR");
}

function formatarDataSegura(iso: string): string {
  if (!iso || iso === "—") return "—";
  return formatarDataBR(iso);
}

const DIAS_SEMANA = [
  "Domingo",
  "Segunda-feira",
  "Terça-feira",
  "Quarta-feira",
  "Quinta-feira",
  "Sexta-feira",
  "Sábado",
];

type DestaqueCard = {
  label: string;
  valor: string;
  icon: string;
};

type PlanoAcaoBloco = {
  categoria: string;
  texto: string;
  recomendacao: string;
};

function formatarMoeda(valor: number): string {
  return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function truncar(texto: string, max: number): string {
  return texto.length > max ? `${texto.slice(0, max)}…` : texto;
}

function truncarSvg(texto: string, max: number): string {
  return escapeHtml(truncar(texto, max));
}

function pct(part: number, total: number): string {
  return total > 0 ? ((part / total) * 100).toFixed(1) : "0.0";
}

function buildLineChart(
  data: Array<Record<string, string | number>>,
  width: number,
  height: number,
  lines: ChartLine[],
): string {
  const padding = { top: 20, right: 20, bottom: 50, left: 48 };
  const chartW = width - padding.left - padding.right;
  const chartH = height - padding.top - padding.bottom;

  let maxVal = 0;
  for (const row of data) {
    for (const line of lines) {
      const v = Number(row[line.key]) || 0;
      if (v > maxVal) maxVal = v;
    }
  }
  maxVal = maxVal || 1;

  const n = data.length;
  const xStep = n > 1 ? chartW / (n - 1) : 0;

  let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="100%" height="auto">`;

  for (let i = 0; i <= 4; i++) {
    const y = padding.top + chartH - (chartH * i) / 4;
    const val = Math.round((maxVal * i) / 4);
    svg += `<line x1="${padding.left}" y1="${y}" x2="${padding.left + chartW}" y2="${y}" stroke="${BORDER_SEPARATOR}" stroke-width="1"/>`;
    svg += `<text x="${padding.left - 6}" y="${y + 4}" text-anchor="end" font-size="9" fill="${TEXT_LABEL}" font-family="Inter,sans-serif">${val.toLocaleString("pt-BR")}</text>`;
  }

  for (const line of lines) {
    const pts: string[] = [];
    data.forEach((row, i) => {
      const x = padding.left + (n > 1 ? i * xStep : chartW / 2);
      const v = Number(row[line.key]) || 0;
      const y = padding.top + chartH - (v / maxVal) * chartH;
      pts.push(`${x},${y}`);
      svg += `<circle cx="${x}" cy="${y}" r="3.5" fill="${line.color}"/>`;
    });
    if (pts.length > 1) {
      svg += `<polyline fill="none" stroke="${line.color}" stroke-width="2.5" points="${pts.join(" ")}"/>`;
    }
  }

  data.forEach((row, i) => {
    const x = padding.left + (n > 1 ? i * xStep : chartW / 2);
    const label = String(row.label ?? "");
    svg += `<text x="${x}" y="${height - 28}" text-anchor="middle" font-size="9" fill="${TEXT_LABEL}" font-family="Inter,sans-serif">${truncarSvg(label, 8)}</text>`;
  });

  let lx = padding.left;
  const ly = height - 12;
  for (const line of lines) {
    svg += `<rect x="${lx}" y="${ly - 8}" width="14" height="3" rx="1" fill="${line.color}"/>`;
    svg += `<text x="${lx + 18}" y="${ly}" font-size="9" fill="${TEXT_LABEL}" font-family="Inter,sans-serif">${line.label}</text>`;
    lx += 110;
  }

  svg += "</svg>";
  return svg;
}

function buildDonutChart(data: DonutItem[]): string {
  const svgW = 200;
  const chartH = 110;
  const innerR = 28;
  const outerR = 46;
  const cx = svgW / 2;
  const cy = chartH / 2 + 4;
  const total = data.reduce((s, d) => s + d.value, 0) || 1;
  const activeItems = data.filter((d) => d.value > 0);
  const legendRowH = 13;
  const legendStartY = chartH + 10;
  const totalH = legendStartY + activeItems.length * legendRowH + 6;

  let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${svgW} ${totalH}" width="100%" height="auto" style="max-width:240px;max-height:200px;display:block">`;

  let angle = -Math.PI / 2;
  for (const item of data) {
    if (item.value <= 0) continue;
    const slice = (item.value / total) * Math.PI * 2;
    const x1o = cx + outerR * Math.cos(angle);
    const y1o = cy + outerR * Math.sin(angle);
    const x2o = cx + outerR * Math.cos(angle + slice);
    const y2o = cy + outerR * Math.sin(angle + slice);
    const x1i = cx + innerR * Math.cos(angle + slice);
    const y1i = cy + innerR * Math.sin(angle + slice);
    const x2i = cx + innerR * Math.cos(angle);
    const y2i = cy + innerR * Math.sin(angle);
    const large = slice > Math.PI ? 1 : 0;
    svg += `<path d="M ${x1o} ${y1o} A ${outerR} ${outerR} 0 ${large} 1 ${x2o} ${y2o} L ${x1i} ${y1i} A ${innerR} ${innerR} 0 ${large} 0 ${x2i} ${y2i} Z" fill="${item.color}"/>`;
    angle += slice;
  }

  svg += `<text x="${cx}" y="${cy - 2}" text-anchor="middle" font-size="16" font-weight="800" fill="${TEXT_PRIMARY}" font-family="Inter,sans-serif">${total.toLocaleString("pt-BR")}</text>`;
  svg += `<text x="${cx}" y="${cy + 12}" text-anchor="middle" font-size="8" fill="${TEXT_LABEL}" font-family="Inter,sans-serif">TOTAL</text>`;

  let ly = legendStartY;
  const lx = 8;
  for (const item of activeItems) {
    const itemPct = ((item.value / total) * 100).toFixed(1);
    svg += `<rect x="${lx}" y="${ly - 8}" width="8" height="8" rx="1" fill="${item.color}"/>`;
    svg += `<text x="${lx + 12}" y="${ly}" font-size="8" fill="${TEXT_SECONDARY}" font-family="Inter,sans-serif">${truncarSvg(item.label, 22)} (${itemPct}%)</text>`;
    ly += legendRowH;
  }

  svg += "</svg>";
  return svg;
}

function buildHBarChart(data: BarItem[], width: number, height: number, color: string): string {
  const padding = { top: 8, right: 56, bottom: 8, left: 120 };
  const chartW = width - padding.left - padding.right;
  const barH = 24;
  const rowH = barH + 12;
  const maxVal = Math.max(...data.map((d) => d.value), 1);

  let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="100%" height="auto">`;

  data.forEach((item, i) => {
    const y = padding.top + i * rowH;
    const barW = (item.value / maxVal) * chartW;
    svg += `<text x="${padding.left - 6}" y="${y + barH / 2 + 4}" text-anchor="end" font-size="9" fill="${TEXT_LABEL}" font-family="Inter,sans-serif">${truncarSvg(item.label, 18)}</text>`;
    svg += `<rect x="${padding.left}" y="${y}" width="${chartW}" height="${barH}" rx="4" fill="rgba(47,106,247,0.1)"/>`;
    svg += `<rect x="${padding.left}" y="${y}" width="${Math.max(barW, 2)}" height="${barH}" rx="4" fill="${color}"/>`;
    svg += `<text x="${padding.left + Math.max(barW, 2) + 8}" y="${y + barH / 2 + 4}" font-size="9" fill="${TEXT_PRIMARY}" font-weight="600" font-family="Inter,sans-serif">${item.value.toLocaleString("pt-BR")}</text>`;
  });

  svg += "</svg>";
  return svg;
}

function SvgChart({ html }: { html: string }) {
  return <div dangerouslySetInnerHTML={{ __html: html }} />;
}

function DonutChartContainer({ html }: { html: string }) {
  return (
    <div style={{ maxWidth: 280, maxHeight: 260, overflow: "hidden", width: "100%" }}>
      <div
        style={{ maxWidth: 240, maxHeight: 200, overflow: "hidden" }}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </div>
  );
}

type Props = {
  data: RelatoriosBarbeariaData;
};

export function RelatoriosBarbeariaPrintClient({ data }: Props) {
  const segmentoLabel = vocabDe(data.nicho).dashboardTitulo;
  const [mounted, setMounted] = useState(false);
  const agora = new Date();
  const dataGeracao = agora.toLocaleDateString("pt-BR");
  const horaGeracao = agora.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  const periodoDe = formatarDataBR(data.periodo.de);
  const periodoAte = formatarDataBR(data.periodo.ate);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    const timer = setTimeout(() => window.print(), 1500);
    return () => clearTimeout(timer);
  }, [data, mounted]);

  const stats = useMemo(() => {
    const { agendamentos } = data;
    const total = agendamentos.length;
    const realizados = agendamentos.filter((a) => a.status === "COMPARECEU").length;
    const cancelados = agendamentos.filter((a) => a.status === "CANCELADO").length;
    const confirmados = agendamentos.filter((a) => a.status === "CONFIRMADO").length;
    const pendentes = agendamentos.filter(
      (a) => a.status === "AGUARDANDO" || a.status === "FALTOU",
    ).length;

    const receitaPaga = agendamentos
      .filter((a) => a.pagamentoStatus === "PAGO")
      .reduce((s, a) => s + (a.valorCobrado ?? 0), 0);

    const receitaRealizada = agendamentos
      .filter((a) => a.status === "COMPARECEU")
      .reduce((s, a) => s + (a.valorCobrado ?? 0), 0);

    const receitaPendente = agendamentos
      .filter((a) => a.pagamentoStatus === "PENDENTE")
      .reduce((s, a) => s + (a.valorCobrado ?? 0), 0);

    const ticketMedio = realizados > 0 ? receitaPaga / realizados : 0;
    const taxaConclusao = total > 0 ? (realizados / total) * 100 : 0;
    const taxaCancelamento = total > 0 ? (cancelados / total) * 100 : 0;
    const inadimplencia =
      receitaRealizada > 0 ? (receitaPendente / receitaRealizada) * 100 : 0;

    const servicosMap: Record<string, { qtd: number; receita: number }> = {};
    agendamentos.forEach((a) => {
      if (!servicosMap[a.servicoNome]) {
        servicosMap[a.servicoNome] = { qtd: 0, receita: 0 };
      }
      servicosMap[a.servicoNome].qtd++;
      if (a.pagamentoStatus === "PAGO") {
        servicosMap[a.servicoNome].receita += a.valorCobrado ?? 0;
      }
    });

    const servicosRanking = Object.entries(servicosMap)
      .map(([nome, { qtd, receita }]) => ({
        nome,
        qtd,
        receita,
        pct: pct(qtd, total),
        ticket: qtd > 0 ? receita / qtd : 0,
      }))
      .sort((a, b) => b.qtd - a.qtd);

    const profMap: Record<
      string,
      { atendimentos: number; receita: number; realizados: number; total: number }
    > = {};
    agendamentos.forEach((a) => {
      if (!profMap[a.profissionalNome]) {
        profMap[a.profissionalNome] = {
          atendimentos: 0,
          receita: 0,
          realizados: 0,
          total: 0,
        };
      }
      profMap[a.profissionalNome].total++;
      if (a.status === "COMPARECEU") {
        profMap[a.profissionalNome].atendimentos++;
        profMap[a.profissionalNome].realizados++;
      }
      if (a.pagamentoStatus === "PAGO") {
        profMap[a.profissionalNome].receita += a.valorCobrado ?? 0;
      }
    });

    const profissionais = Object.entries(profMap)
      .map(([nome, p]) => ({
        nome,
        atendimentos: p.atendimentos,
        receita: p.receita,
        ticket: p.atendimentos > 0 ? p.receita / p.atendimentos : 0,
        taxaConclusao: p.total > 0 ? (p.realizados / p.total) * 100 : 0,
      }))
      .sort((a, b) => b.atendimentos - a.atendimentos);

    const de = new Date(data.periodo.de);
    const ate = new Date(data.periodo.ate);
    const dias = Math.ceil((ate.getTime() - de.getTime()) / (1000 * 60 * 60 * 24));
    const porSemana = dias <= 45;

    const evolucaoEntries: { key: string; label: string; value: number }[] = [];
    agendamentos.forEach((a) => {
      const d = new Date(a.data);
      let key: string;
      let label: string;
      if (porSemana) {
        const start = new Date(d);
        start.setDate(d.getDate() - d.getDay());
        key = start.toISOString().split("T")[0];
        label = start.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
      } else {
        key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
        label = d.toLocaleDateString("pt-BR", { month: "short", year: "2-digit" });
      }
      const existing = evolucaoEntries.find((e) => e.key === key);
      if (existing) existing.value++;
      else evolucaoEntries.push({ key, label, value: 1 });
    });

    const evolucaoData = evolucaoEntries
      .sort((a, b) => a.key.localeCompare(b.key))
      .map((e) => ({ label: e.label, agendamentos: e.value }));

    const statusDonut: DonutItem[] = [
      { label: "Confirmado", value: confirmados, color: STATUS_COLORS.CONFIRMADO },
      { label: "Realizado", value: realizados, color: STATUS_COLORS.COMPARECEU },
      { label: "Cancelado", value: cancelados, color: STATUS_COLORS.CANCELADO },
      { label: "Pendente", value: pendentes, color: STATUS_COLORS.AGUARDANDO },
    ].filter((s) => s.value > 0);

    const top8Servicos: BarItem[] = servicosRanking
      .slice(0, 8)
      .map((s) => ({ label: s.nome, value: s.qtd }));

    const servicosPorReceita = [...servicosRanking].sort((a, b) => b.receita - a.receita);

    const clienteVisitas: Record<string, number> = {};
    agendamentos.forEach((a) => {
      if (a.status !== "COMPARECEU") return;
      const nome = a.clienteNome?.trim() || "Cliente sem nome";
      clienteVisitas[nome] = (clienteVisitas[nome] ?? 0) + 1;
    });
    const clienteMaisFiel = Object.entries(clienteVisitas).sort((a, b) => b[1] - a[1])[0] ?? null;

    const porDiaSemana = [0, 0, 0, 0, 0, 0, 0];
    agendamentos.forEach((a) => {
      porDiaSemana[new Date(a.data).getDay()]++;
    });
    const totalAg = agendamentos.length;
    const diaMaisCheio = porDiaSemana.reduce(
      (best, count, idx) => (count > best.count ? { idx, count } : best),
      { idx: 0, count: 0 },
    );
    const diaMaisCheioPct = totalAg > 0 ? (diaMaisCheio.count / totalAg) * 100 : 0;

    const topServicoReceita = servicosPorReceita[0] ?? null;
    const topServicoReceitaPct =
      receitaPaga > 0 && topServicoReceita
        ? (topServicoReceita.receita / receitaPaga) * 100
        : 0;

    const topProfPct =
      realizados > 0 && profissionais[0]
        ? (profissionais[0].atendimentos / realizados) * 100
        : 0;

    const top5Gasto = (data.clientesAnalise?.topGasto ?? []).slice(0, 5);
    const top5GastoTotal = top5Gasto.reduce((s, c) => s + (c.totalGasto ?? 0), 0);
    const top5GastoPct = receitaPaga > 0 ? (top5GastoTotal / receitaPaga) * 100 : 0;

    return {
      total,
      realizados,
      cancelados,
      receitaPaga,
      receitaRealizada,
      receitaPendente,
      ticketMedio,
      taxaConclusao,
      taxaCancelamento,
      inadimplencia,
      servicosRanking,
      topServico: servicosRanking[0] ?? null,
      profissionais,
      topProf: profissionais[0] ?? null,
      evolucaoData,
      statusDonut,
      top8Servicos,
      servicosPorReceita,
      clienteMaisFiel,
      porDiaSemana,
      diaMaisCheio,
      diaMaisCheioPct,
      topServicoReceita,
      topServicoReceitaPct,
      topProfPct,
      top5GastoPct,
    };
  }, [data]);

  const destaques = useMemo((): DestaqueCard[] => {
    const cards: DestaqueCard[] = [];

    if (stats.topProf) {
      cards.push({
        label:
          data.nicho === "PETSHOP" ? "Profissional do mês" : "Barbeiro do mês",
        valor: stats.topProf.nome,
        icon: "user",
      });
    }

    cards.push({
      label: "Maior faturamento",
      valor: formatarMoeda(stats.receitaPaga),
      icon: "money",
    });

    if (data.avaliacoesDetalhe?.length) {
      const profNotas: Record<string, { sum: number; count: number }> = {};
      for (const av of data.avaliacoesDetalhe) {
        const nome = av.profissionalNome?.trim();
        if (!nome) continue;
        if (!profNotas[nome]) profNotas[nome] = { sum: 0, count: 0 };
        profNotas[nome].sum += av.nota;
        profNotas[nome].count++;
      }
      const melhorProf = Object.entries(profNotas)
        .map(([nome, { sum, count }]) => ({ nome, media: sum / count }))
        .sort((a, b) => b.media - a.media)[0];
      if (melhorProf) {
        cards.push({
          label: "Melhor avaliação",
          valor: `${melhorProf.nome} (${melhorProf.media.toFixed(1)} / 5)`,
          icon: "star",
        });
      }
    }

    if (stats.topServico) {
      cards.push({
        label: "Serviço campeão",
        valor: stats.topServico.nome,
        icon: "scissors",
      });
    }

    if (stats.clienteMaisFiel) {
      cards.push({
        label:
          data.nicho === "PETSHOP" ? "Tutor mais fiel" : "Cliente mais fiel",
        valor: `${stats.clienteMaisFiel[0]} (${stats.clienteMaisFiel[1]} visitas)`,
        icon: "heart",
      });
    }

    const prev = data.periodoAnterior;
    if (prev && (prev.receita > 0 || prev.agendamentos > 0)) {
      const atual = stats.receitaPaga;
      const crescimento =
        prev.receita > 0 ? ((atual - prev.receita) / prev.receita) * 100 : null;
      if (crescimento != null) {
        const sinal = crescimento >= 0 ? "+" : "";
        cards.push({
          label: "Crescimento",
          valor: `${sinal}${crescimento.toFixed(1)}% vs período anterior`,
          icon: "trend",
        });
      }
    }

    return cards.slice(0, 6);
  }, [data, stats]);

  const planoAcao = useMemo((): PlanoAcaoBloco[] => {
    const blocos: PlanoAcaoBloco[] = [];
    const ca = data.clientesAnalise;

    if ((ca?.resumo?.clientesEmRisco ?? 0) > 0) {
      blocos.push({
        categoria: "FIDELIZAÇÃO",
        texto: `${ca.resumo.clientesEmRisco} clientes não retornam há mais de 31 dias.`,
        recomendacao:
          "Envie uma campanha de WhatsApp com um benefício para reativação.",
      });
    }

    if (stats.diaMaisCheioPct > 35) {
      blocos.push({
        categoria: "AGENDA",
        texto: `${DIAS_SEMANA[stats.diaMaisCheio.idx]} concentrou ${stats.diaMaisCheioPct.toFixed(1)}% dos agendamentos do período.`,
        recomendacao:
          "Considere ampliar horários ou disponibilizar outro profissional neste dia.",
      });
    }

    if (stats.topServicoReceitaPct > 50 && stats.topServicoReceita) {
      blocos.push({
        categoria: "RECEITA",
        texto: `O serviço ${stats.topServicoReceita.nome} representa ${stats.topServicoReceitaPct.toFixed(1)}% do faturamento.`,
        recomendacao: "Oferecer serviços complementares pode aumentar o ticket médio.",
      });
    }

    if (stats.topProfPct > 50 && stats.topProf) {
      blocos.push({
        categoria: "EQUIPE",
        texto: `${stats.topProf.nome} realizou ${stats.topProfPct.toFixed(1)}% dos atendimentos do período.`,
        recomendacao:
          "Redistribuir parte da agenda pode reduzir gargalos operacionais.",
      });
    }

    if (stats.top5GastoPct > 15) {
      blocos.push({
        categoria: "CLIENTES VIP",
        texto: `Cinco clientes representam ${stats.top5GastoPct.toFixed(1)}% do faturamento do período.`,
        recomendacao:
          "Oferecer benefícios exclusivos para este grupo aumenta retenção.",
      });
    }

    const nota = data.avaliacoesResumo?.notaMedia;
    if (nota != null && data.avaliacoesResumo.total > 0 && nota < 4.5) {
      blocos.push({
        categoria: "AVALIAÇÕES",
        texto: `A nota média do período foi ${nota.toFixed(1)}.`,
        recomendacao: "Revise os atendimentos com avaliação inferior a 4 estrelas.",
      });
    }

    if ((ca?.resumo?.clientesPerdidos ?? 0) > 0) {
      blocos.push({
        categoria: "CLIENTES PERDIDOS",
        texto: `${ca.resumo.clientesPerdidos} clientes não retornam há mais de 90 dias.`,
        recomendacao:
          "Considere uma campanha de reativação com desconto progressivo.",
      });
    }

    return blocos;
  }, [data, stats]);

  const insights = useMemo(() => {
    const pa = data.produtosAnalise;
    const pl = data.planosAnalise;
    const receitaTotalFinanceiro =
      data.receitaServicos + pa.receitaProdutos + pl.receitaPlanos;

    const items = [
      stats.topServico
        ? `${stats.topServico.nome} foi o serviço mais realizado, representando ${stats.topServico.pct}% do total.`
        : "Não há dados suficientes para identificar o serviço mais realizado.",
      stats.topProf
        ? `${stats.topProf.nome} liderou em atendimentos com ${stats.topProf.atendimentos} realizados no período.`
        : "Não há dados suficientes para identificar o profissional com mais atendimentos.",
      `A taxa de conclusão do período foi de ${stats.taxaConclusao.toFixed(1)}% (${stats.realizados} de ${stats.total} agendamentos).`,
    ];

    if (pa.receitaProdutos > 0) {
      items.push(
        `Produtos geraram ${formatarMoeda(pa.receitaProdutos)} em receita (${pct(pa.receitaProdutos, receitaTotalFinanceiro)}% do total financeiro).`,
      );
    }

    if (pa.topProdutos.length > 0) {
      items.push(
        `O produto mais vendido foi ${pa.topProdutos[0].nome}, com ${pa.topProdutos[0].quantidade} unidades.`,
      );
    }

    if (pl.receitaPlanos > 0 || pl.totalAssinaturasAtivas > 0) {
      items.push(
        `Planos: ${pl.totalAssinaturasAtivas} assinaturas ativas${pl.receitaPlanos > 0 ? `, ${formatarMoeda(pl.receitaPlanos)} em receita no período` : ""}.`,
      );
    }

    return items;
  }, [data, stats]);

  const conclusao = useMemo(() => {
    const pa = data.produtosAnalise;
    const pl = data.planosAnalise;
    const receitaTotalFinanceiro =
      data.receitaServicos + pa.receitaProdutos + pl.receitaPlanos;

    let texto = `No período de ${periodoDe} a ${periodoAte}, ${data.negocio} registrou ${stats.total.toLocaleString("pt-BR")} agendamentos, dos quais ${stats.realizados.toLocaleString("pt-BR")} foram concluídos. A receita confirmada totalizou ${formatarMoeda(stats.receitaPaga)}, com ticket médio de ${formatarMoeda(stats.ticketMedio)}.`;

    if (stats.cancelados > 0) {
      texto += ` Houve ${stats.cancelados} cancelamentos (${stats.taxaCancelamento.toFixed(1)}% do total).`;
    } else {
      texto += " Não foram registrados cancelamentos no período.";
    }

    if (stats.topServico) {
      texto += ` O serviço de maior demanda foi ${stats.topServico.nome}.`;
    }

    if (pa.receitaProdutos > 0) {
      texto += ` Produtos representaram ${pct(pa.receitaProdutos, receitaTotalFinanceiro)}% da receita total.`;
    }

    if (pl.receitaPlanos > 0) {
      texto += ` Planos geraram ${formatarMoeda(pl.receitaPlanos)} em receita no período.`;
    }

    if (pl.totalUsosPeriodo > 0) {
      texto += ` Foram consumidos ${pl.totalUsosPeriodo.toLocaleString("pt-BR")} usos de planos.`;
    }

    return texto;
  }, [data, stats, periodoDe, periodoAte]);

  const thStyle: React.CSSProperties = {
    padding: "10px 12px",
    textAlign: "left",
    fontWeight: 700,
    fontSize: 10,
    letterSpacing: "1.5px",
    textTransform: "uppercase",
    color: TEXT_TERTIARY,
    borderBottom: `2px solid ${AZUL_PLATAFORMA}`,
    background: "transparent",
  };

  const tdStyle: React.CSSProperties = {
    padding: "10px 12px",
    minHeight: 40,
    borderBottom: `1px solid ${BORDER_SEPARATOR}`,
    fontSize: 12,
    color: TEXT_PRIMARY,
  };

  const basePageStyle: React.CSSProperties = {
    width: "210mm",
    minHeight: "297mm",
    position: "relative",
    overflow: "hidden",
    background: "#FFFFFF",
    padding: "20mm 20mm 28mm",
  };

  function withPageBreak(isLast: boolean, extra?: React.CSSProperties): React.CSSProperties {
    return {
      ...basePageStyle,
      ...extra,
      ...(isLast ? {} : { pageBreakAfter: "always" }),
    };
  }

  function rowBg(index: number): React.CSSProperties {
    return { background: index % 2 === 0 ? "#FFFFFF" : BG_SUBTLE };
  }

  function PageHeader({ secao }: { secao: string }) {
    return (
      <div style={{ marginBottom: 20 }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontSize: 9,
            color: TEXT_LABEL,
            fontWeight: 500,
            letterSpacing: "0.3px",
          }}
        >
          <span>{data.negocio.toUpperCase()}</span>
          <span>{secao}</span>
        </div>
        <div style={{ height: 1, background: BORDER_SEPARATOR, marginTop: 8 }} />
      </div>
    );
  }

  function PageFooter({ pagina }: { pagina: number }) {
    return (
      <div style={{ position: "absolute", bottom: 16, left: 20, right: 20 }}>
        <div style={{ height: 1, background: BORDER_SEPARATOR, marginBottom: 8 }} />
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontSize: 9,
            color: TEXT_LABEL,
          }}
        >
          <span>Relatório de Desempenho — {segmentoLabel}</span>
          <span>
            Página {pagina} de {TOTAL_PAGINAS}
          </span>
          <span>
            {dataGeracao} {horaGeracao}
          </span>
        </div>
      </div>
    );
  }

  function SectionTitle({ secao, titulo }: { secao: string; titulo: string }) {
    return (
      <div style={{ borderLeft: `3px solid ${AZUL_PLATAFORMA}`, paddingLeft: 12, marginBottom: 20 }}>
        <div
          style={{
            fontSize: 10,
            letterSpacing: "2px",
            color: AZUL_PLATAFORMA,
            textTransform: "uppercase",
            fontWeight: 700,
          }}
        >
          {secao}
        </div>
        <div
          style={{
            fontSize: 22,
            fontWeight: 800,
            color: TEXT_PRIMARY,
            letterSpacing: "-0.5px",
          }}
        >
          {titulo}
        </div>
      </div>
    );
  }

  function InsightsBlock() {
    return (
      <div
        className="insight-block"
        style={{
          marginTop: "auto",
          padding: "16px 20px",
          background: BG_SUBTLE,
          borderRadius: "0 8px 8px 0",
          borderLeft: `3px solid ${AZUL_PLATAFORMA}`,
        }}
      >
        {insights.map((txt) => (
          <p
            key={txt}
            style={{
              fontSize: 12,
              color: TEXT_SECONDARY,
              lineHeight: 1.8,
              marginBottom: 6,
              display: "flex",
              gap: 8,
              alignItems: "flex-start",
            }}
          >
            <span style={{ color: AZUL_PLATAFORMA, fontSize: 10, lineHeight: "1.8", flexShrink: 0 }}>
              ▪
            </span>
            <span>{txt}</span>
          </p>
        ))}
      </div>
    );
  }

  function LogoCapa() {
    if (data.logoUrl) {
      return (
        <img
          src={data.logoUrl}
          alt={data.negocio}
          style={{
            maxHeight: 120,
            maxWidth: 240,
            objectFit: "contain",
            marginBottom: 28,
          }}
        />
      );
    }
    return (
      <h2
        style={{
          fontSize: 42,
          fontWeight: 800,
          color: "#FFFFFF",
          letterSpacing: "-1px",
          lineHeight: 1.1,
          marginBottom: 28,
          textAlign: "center",
        }}
      >
        {data.negocio}
      </h2>
    );
  }

  function KpiCardPremium({
    label,
    valor,
    cor,
  }: {
    label: string;
    valor: string;
    cor: string;
  }) {
    return (
      <div
        className="kpi-card"
        style={{
          background: "#FFFFFF",
          border: `1px solid ${BORDER_SEPARATOR}`,
          borderRadius: 16,
          padding: 24,
          borderTop: `3px solid ${cor}`,
        }}
      >
        <div
          style={{
            width: 12,
            height: 12,
            borderRadius: "50%",
            background: cor,
            marginBottom: 12,
          }}
        />
        <div
          style={{
            fontSize: 36,
            fontWeight: 900,
            color: TEXT_PRIMARY,
            lineHeight: 1,
            letterSpacing: "-2px",
          }}
        >
          {valor}
        </div>
        <div style={{ fontSize: 12, color: TEXT_TERTIARY, fontWeight: 500, marginTop: 8 }}>
          {label}
        </div>
      </div>
    );
  }

  function DestaqueIconSvg({ tipo }: { tipo: string }) {
    const props = {
      width: 28,
      height: 28,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: AZUL_PLATAFORMA,
      strokeWidth: 2,
      strokeLinecap: "round" as const,
      strokeLinejoin: "round" as const,
    };
    switch (tipo) {
      case "user":
        return (
          <svg {...props}>
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
            <circle cx="12" cy="7" r="4" />
          </svg>
        );
      case "money":
        return (
          <svg {...props}>
            <line x1="12" y1="1" x2="12" y2="23" />
            <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
          </svg>
        );
      case "star":
        return (
          <svg {...props}>
            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
          </svg>
        );
      case "scissors":
        return (
          <svg {...props}>
            <circle cx="6" cy="6" r="3" />
            <circle cx="6" cy="18" r="3" />
            <line x1="20" y1="4" x2="8.12" y2="15.88" />
            <line x1="14.47" y1="14.48" x2="20" y2="20" />
            <line x1="8.12" y1="8.12" x2="12" y2="12" />
          </svg>
        );
      case "heart":
        return (
          <svg {...props}>
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
          </svg>
        );
      case "trend":
        return (
          <svg {...props}>
            <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
            <polyline points="17 6 23 6 23 12" />
          </svg>
        );
      default:
        return (
          <svg {...props}>
            <circle cx="12" cy="12" r="10" />
          </svg>
        );
    }
  }

  const ca = data.clientesAnalise ?? {
    resumo: {
      clientesAtendidosNoPeriodo: 0,
      clientesNovosNoPeriodo: 0,
      clientesRecorrentes: 0,
      clientesEmRisco: 0,
      clientesPerdidos: 0,
    },
    topFrequencia: [],
    topGasto: [],
    sumidos: [],
    sumidosOcultos: 0,
  };

  const kpiCards = [
    { label: "Total de agendamentos", valor: stats.total.toLocaleString("pt-BR"), cor: AZUL_PLATAFORMA },
    { label: "Realizados", valor: stats.realizados.toLocaleString("pt-BR"), cor: "#22C55E" },
    { label: "Cancelados", valor: stats.cancelados.toLocaleString("pt-BR"), cor: "#EF4444" },
    { label: "Receita do período", valor: formatarMoeda(stats.receitaPaga), cor: AZUL_PLATAFORMA },
    { label: "Ticket médio", valor: formatarMoeda(stats.ticketMedio), cor: "#4F46E5" },
    {
      label: "Taxa de conclusão",
      valor: `${stats.taxaConclusao.toFixed(1)}%`,
      cor: "#22C55E",
    },
  ];

  if (!mounted) return null;

  return createPortal(
    <div id="print-root">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap');

        #print-root {
          font-family: 'Inter', sans-serif;
          background: #FFFFFF;
          color: #0F172A;
          -webkit-print-color-adjust: exact;
          print-color-adjust: exact;
        }

        #print-root * { margin: 0; padding: 0; box-sizing: border-box; }

        @media screen {
          #print-root .screen-wrapper { background: #e5e7eb; }
          #print-root .page {
            box-shadow: 0 4px 24px rgba(0,0,0,0.18), 0 1px 4px rgba(0,0,0,0.10);
            border-radius: 2px;
          }
        }

        @media print {
          #print-root * {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          #print-root .no-print { display: none !important; }
          #print-root .screen-wrapper {
            display: block !important;
            background: white !important;
            padding: 0 !important;
            gap: 0 !important;
            min-height: auto !important;
          }
          #print-root .page {
            width: 210mm !important;
            min-height: 0 !important;
            height: 297mm !important;
            overflow: hidden !important;
            position: relative !important;
            box-shadow: none !important;
            border-radius: 0 !important;
          }
          #print-root table { page-break-inside: avoid !important; }
          #print-root tr { page-break-inside: avoid !important; }
          #print-root svg { overflow: hidden !important; }
          #print-root .kpi-card { page-break-inside: avoid !important; }
          #print-root .insight-block { page-break-inside: avoid !important; }
        }

        #print-root .page {
          width: 210mm;
          min-height: 297mm;
          position: relative;
          overflow: hidden;
          background: white;
        }
      `}</style>

      <button
        type="button"
        className="no-print"
        onClick={() => window.print()}
        style={{
          position: "fixed",
          top: 16,
          right: 16,
          zIndex: 9999,
          padding: "10px 20px",
          background: AZUL_PLATAFORMA,
          color: "#FFFFFF",
          border: "none",
          borderRadius: 8,
          fontFamily: "Inter, sans-serif",
          fontSize: 14,
          fontWeight: 600,
          cursor: "pointer",
          boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
        }}
      >
        Imprimir / Salvar PDF
      </button>

      <div
        className="screen-wrapper"
        style={{
          background: "#e5e7eb",
          minHeight: "100vh",
          padding: "32px 0",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: "24px",
        }}
      >
        {/* CAPA */}
        <div
          className="page"
          style={{
            width: "210mm",
            minHeight: "297mm",
            position: "relative",
            overflow: "hidden",
            pageBreakAfter: "always",
            background: DARK,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            alignItems: "center",
            padding: "40mm 30mm",
          }}
        >
          <div style={{ textAlign: "center", zIndex: 1 }}>
            <LogoCapa />
            {!data.logoUrl ? null : (
              <h1
                style={{
                  fontSize: 36,
                  fontWeight: 800,
                  color: "#FFFFFF",
                  letterSpacing: "-1px",
                  lineHeight: 1.1,
                  marginBottom: 16,
                }}
              >
                {data.negocio}
              </h1>
            )}
            <p
              style={{
                fontSize: 22,
                fontWeight: 600,
                color: AZUL_PLATAFORMA,
                marginBottom: 20,
              }}
            >
              Relatório de Desempenho
            </p>
            <div
              style={{
                width: 80,
                height: 2,
                background: AZUL_PLATAFORMA,
                margin: "0 auto 24px",
              }}
            />
            <p style={{ fontSize: 13, color: "#94A3B8", marginBottom: 6 }}>
              Período: {periodoDe} a {periodoAte}
            </p>
            <p style={{ fontSize: 13, color: "#94A3B8", marginBottom: 6 }}>
              Gerado em: {dataGeracao} às {horaGeracao}
            </p>
            <p style={{ fontSize: 13, color: "#94A3B8" }}>
              Gerado por: {data.geradoPor}
            </p>
          </div>
          <div
            style={{
              position: "absolute",
              bottom: 0,
              left: 0,
              right: 0,
              height: 6,
              background: AZUL_PLATAFORMA,
            }}
          />
        </div>

        {/* RESUMO EXECUTIVO */}
        <div className="page" style={withPageBreak(false, { display: "flex", flexDirection: "column" })}>
          <PageHeader secao="Resumo Executivo" />
          <SectionTitle secao="Resumo Executivo" titulo="Indicadores Principais" />
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16 }}>
            {kpiCards.map((kpi) => (
              <KpiCardPremium key={kpi.label} label={kpi.label} valor={kpi.valor} cor={kpi.cor} />
            ))}
          </div>
          <InsightsBlock />
          <PageFooter pagina={2} />
        </div>

        {/* EVOLUÇÃO E STATUS */}
        <div className="page" style={withPageBreak(false, { display: "flex", flexDirection: "column" })}>
          <PageHeader secao="Evolução e Status" />
          <SectionTitle secao="Operacional" titulo="Evolução e Status" />
          <div style={{ display: "flex", gap: 24 }}>
            <div style={{ flex: 1 }}>
              {stats.evolucaoData.length > 0 ? (
                <SvgChart
                  html={buildLineChart(
                    stats.evolucaoData as unknown as Array<Record<string, string | number>>,
                    400,
                    200,
                    [{ key: "agendamentos", color: AZUL_PLATAFORMA, label: "Agendamentos" }],
                  )}
                />
              ) : (
                <p style={{ fontSize: 12, color: TEXT_LABEL }}>Sem dados no período</p>
              )}
            </div>
            <div style={{ flex: 1, maxWidth: 280 }}>
              {stats.statusDonut.length > 0 ? (
                <DonutChartContainer html={buildDonutChart(stats.statusDonut)} />
              ) : (
                <p style={{ fontSize: 12, color: TEXT_LABEL }}>Sem dados no período</p>
              )}
            </div>
          </div>
          <InsightsBlock />
          <PageFooter pagina={3} />
        </div>

        {/* RANKING DE SERVIÇOS */}
        <div className="page" style={withPageBreak(false, { display: "flex", flexDirection: "column" })}>
          <PageHeader secao="Serviços" />
          <SectionTitle secao="Serviços" titulo="Ranking de Serviços" />
          <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: 24 }}>
            <thead>
              <tr>
                <th style={thStyle}>Serviço</th>
                <th style={{ ...thStyle, textAlign: "right" }}>Qtd</th>
                <th style={{ ...thStyle, textAlign: "right" }}>Receita</th>
                <th style={{ ...thStyle, textAlign: "right" }}>% do total</th>
                <th style={{ ...thStyle, textAlign: "right" }}>Ticket médio</th>
              </tr>
            </thead>
            <tbody>
              {stats.servicosRanking.map((s, i) => (
                <tr key={s.nome} style={rowBg(i)}>
                  <td style={{ ...tdStyle, fontWeight: 500, background: "transparent" }}>{s.nome}</td>
                  <td style={{ ...tdStyle, textAlign: "right", background: "transparent" }}>{s.qtd}</td>
                  <td style={{ ...tdStyle, textAlign: "right", background: "transparent" }}>
                    {formatarMoeda(s.receita)}
                  </td>
                  <td style={{ ...tdStyle, textAlign: "right", background: "transparent" }}>
                    {s.pct}%
                  </td>
                  <td style={{ ...tdStyle, textAlign: "right", background: "transparent" }}>
                    {formatarMoeda(s.ticket)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {stats.top8Servicos.length > 0 ? (
            <SvgChart html={buildHBarChart(stats.top8Servicos, 700, 280, AZUL_PLATAFORMA)} />
          ) : null}
          <PageFooter pagina={4} />
        </div>

        {/* PRODUTIVIDADE */}
        <div className="page" style={withPageBreak(false, { display: "flex", flexDirection: "column" })}>
          <PageHeader secao="Equipe" />
          <SectionTitle secao="Equipe" titulo="Produtividade da Equipe" />
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr>
                <th style={thStyle}>Profissional</th>
                <th style={{ ...thStyle, textAlign: "right" }}>Atendimentos</th>
                <th style={{ ...thStyle, textAlign: "right" }}>Receita gerada</th>
                <th style={{ ...thStyle, textAlign: "right" }}>Ticket médio</th>
                <th style={{ ...thStyle, textAlign: "right" }}>Taxa conclusão</th>
              </tr>
            </thead>
            <tbody>
              {stats.profissionais.map((p, i) => (
                <tr key={p.nome} style={rowBg(i)}>
                  <td style={{ ...tdStyle, fontWeight: 500, background: "transparent" }}>{p.nome}</td>
                  <td style={{ ...tdStyle, textAlign: "right", background: "transparent" }}>
                    {p.atendimentos}
                  </td>
                  <td style={{ ...tdStyle, textAlign: "right", background: "transparent" }}>
                    {formatarMoeda(p.receita)}
                  </td>
                  <td style={{ ...tdStyle, textAlign: "right", background: "transparent" }}>
                    {formatarMoeda(p.ticket)}
                  </td>
                  <td style={{ ...tdStyle, textAlign: "right", background: "transparent" }}>
                    {p.taxaConclusao.toFixed(1)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <InsightsBlock />
          <PageFooter pagina={5} />
        </div>

        {/* CLIENTES */}
        <div className="page" style={withPageBreak(false, { display: "flex", flexDirection: "column" })}>
          <PageHeader secao="Clientes" />
          <SectionTitle secao="Clientes" titulo="Análise de Clientes" />
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(5, 1fr)",
              gap: 10,
              marginBottom: 20,
            }}
          >
            {[
              { label: "Atendidos", valor: ca.resumo.clientesAtendidosNoPeriodo },
              { label: "Novos", valor: ca.resumo.clientesNovosNoPeriodo },
              { label: "Recorrentes", valor: ca.resumo.clientesRecorrentes },
              { label: "Em risco", valor: ca.resumo.clientesEmRisco },
              { label: "Perdidos", valor: ca.resumo.clientesPerdidos },
            ].map((k) => (
              <div
                key={k.label}
                style={{
                  background: BG_SUBTLE,
                  borderRadius: 8,
                  padding: "12px 10px",
                  borderTop: `2px solid ${AZUL_PLATAFORMA}`,
                  textAlign: "center",
                }}
              >
                <div style={{ fontSize: 20, fontWeight: 800, color: TEXT_PRIMARY }}>{k.valor}</div>
                <div style={{ fontSize: 9, color: TEXT_LABEL, marginTop: 4 }}>{k.label}</div>
              </div>
            ))}
          </div>

          <div style={{ fontSize: 11, fontWeight: 700, color: TEXT_TERTIARY, marginBottom: 8, textTransform: "uppercase", letterSpacing: "1px" }}>
            Top frequência
          </div>
          <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: 16, fontSize: 10 }}>
            <thead>
              <tr>
                <th style={thStyle}>Cliente</th>
                <th style={{ ...thStyle, textAlign: "right" }}>Visitas</th>
                <th style={{ ...thStyle, textAlign: "right" }}>Última visita</th>
                <th style={{ ...thStyle, textAlign: "right" }}>Total gasto</th>
                <th style={{ ...thStyle, textAlign: "right" }}>Ticket médio</th>
                <th style={{ ...thStyle, textAlign: "right" }}>Freq. média (dias)</th>
              </tr>
            </thead>
            <tbody>
              {(ca.topFrequencia.length > 0 ? ca.topFrequencia : [{ nome: "—", totalVisitas: 0, ultimaVisita: "—", totalGasto: 0, ticketMedio: 0, frequenciaMediaDias: 0 }]).map((c, i) => (
                <tr key={`${c.nome}-${i}`} style={rowBg(i)}>
                  <td style={{ ...tdStyle, background: "transparent" }}>{c.nome || "Cliente sem nome"}</td>
                  <td style={{ ...tdStyle, textAlign: "right", background: "transparent" }}>{c.totalVisitas ?? 0}</td>
                  <td style={{ ...tdStyle, textAlign: "right", background: "transparent" }}>{formatarDataSegura(c.ultimaVisita)}</td>
                  <td style={{ ...tdStyle, textAlign: "right", background: "transparent" }}>{formatarMoeda(c.totalGasto ?? 0)}</td>
                  <td style={{ ...tdStyle, textAlign: "right", background: "transparent" }}>{formatarMoeda(c.ticketMedio ?? 0)}</td>
                  <td style={{ ...tdStyle, textAlign: "right", background: "transparent" }}>{c.frequenciaMediaDias ?? 0}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div style={{ fontSize: 11, fontWeight: 700, color: TEXT_TERTIARY, marginBottom: 8, textTransform: "uppercase", letterSpacing: "1px" }}>
            Top gasto
          </div>
          <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: 16, fontSize: 10 }}>
            <thead>
              <tr>
                <th style={thStyle}>Cliente</th>
                <th style={{ ...thStyle, textAlign: "right" }}>Total gasto</th>
                <th style={{ ...thStyle, textAlign: "right" }}>Visitas</th>
                <th style={{ ...thStyle, textAlign: "right" }}>Última visita</th>
                <th style={{ ...thStyle, textAlign: "right" }}>Ticket médio</th>
              </tr>
            </thead>
            <tbody>
              {(ca.topGasto.length > 0 ? ca.topGasto : [{ nome: "—", totalGasto: 0, totalVisitas: 0, ultimaVisita: "—", ticketMedio: 0 }]).slice(0, 10).map((c, i) => (
                <tr key={`${c.nome}-gasto-${i}`} style={rowBg(i)}>
                  <td style={{ ...tdStyle, background: "transparent" }}>{c.nome || "Cliente sem nome"}</td>
                  <td style={{ ...tdStyle, textAlign: "right", background: "transparent" }}>{formatarMoeda(c.totalGasto ?? 0)}</td>
                  <td style={{ ...tdStyle, textAlign: "right", background: "transparent" }}>{c.totalVisitas ?? 0}</td>
                  <td style={{ ...tdStyle, textAlign: "right", background: "transparent" }}>{formatarDataSegura(c.ultimaVisita)}</td>
                  <td style={{ ...tdStyle, textAlign: "right", background: "transparent" }}>{formatarMoeda(c.ticketMedio ?? 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div style={{ fontSize: 11, fontWeight: 700, color: TEXT_TERTIARY, marginBottom: 8, textTransform: "uppercase", letterSpacing: "1px" }}>
            Clientes sumidos (31–90 dias)
          </div>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 10 }}>
            <thead>
              <tr>
                <th style={thStyle}>Cliente</th>
                <th style={{ ...thStyle, textAlign: "right" }}>Última visita</th>
                <th style={{ ...thStyle, textAlign: "right" }}>Dias sem visitar</th>
                <th style={{ ...thStyle, textAlign: "right" }}>Visitas (hist.)</th>
                <th style={{ ...thStyle, textAlign: "right" }}>Gasto (hist.)</th>
              </tr>
            </thead>
            <tbody>
              {(ca.sumidos.length > 0 ? ca.sumidos : []).map((c, i) => (
                <tr key={`${c.nome}-sumido-${i}`} style={rowBg(i)}>
                  <td style={{ ...tdStyle, background: "transparent" }}>{c.nome || "Cliente sem nome"}</td>
                  <td style={{ ...tdStyle, textAlign: "right", background: "transparent" }}>{formatarDataSegura(c.ultimaVisita)}</td>
                  <td style={{ ...tdStyle, textAlign: "right", background: "transparent" }}>{c.diasSemVisitar ?? 0}</td>
                  <td style={{ ...tdStyle, textAlign: "right", background: "transparent" }}>{c.totalVisitasHistorico ?? 0}</td>
                  <td style={{ ...tdStyle, textAlign: "right", background: "transparent" }}>{formatarMoeda(c.totalGastoHistorico ?? 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {ca.sumidosOcultos > 0 ? (
            <p style={{ fontSize: 10, color: TEXT_LABEL, marginTop: 8, fontStyle: "italic" }}>
              + {ca.sumidosOcultos} clientes ocultos
            </p>
          ) : null}
          <PageFooter pagina={6} />
        </div>

        {/* DESTAQUES DO PERÍODO */}
        <div
          className="page"
          style={withPageBreak(false, {
            display: "flex",
            flexDirection: "column",
            background: DARK,
            color: "#FFFFFF",
          })}
        >
          <div style={{ marginBottom: 20 }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                fontSize: 9,
                color: "#94A3B8",
                fontWeight: 500,
                letterSpacing: "0.3px",
              }}
            >
              <span>{data.negocio.toUpperCase()}</span>
              <span>Destaques</span>
            </div>
            <div style={{ height: 1, background: "#1E293B", marginTop: 8 }} />
          </div>
          <div style={{ borderLeft: `3px solid ${AZUL_PLATAFORMA}`, paddingLeft: 12, marginBottom: 24 }}>
            <div style={{ fontSize: 10, letterSpacing: "2px", color: AZUL_PLATAFORMA, textTransform: "uppercase", fontWeight: 700 }}>
              Destaques
            </div>
            <div style={{ fontSize: 22, fontWeight: 800, color: "#FFFFFF", letterSpacing: "-0.5px" }}>
              Destaques do Período
            </div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 16, flex: 1 }}>
            {(destaques.length > 0 ? destaques : [{ label: "Sem destaques", valor: "—", icon: "default" }]).map((card) => (
              <div
                key={card.label}
                style={{
                  background: "#111318",
                  borderRadius: 12,
                  padding: 24,
                  borderTop: `3px solid ${AZUL_PLATAFORMA}`,
                  display: "flex",
                  flexDirection: "column",
                  gap: 12,
                  minHeight: 120,
                }}
              >
                <DestaqueIconSvg tipo={card.icon} />
                <div style={{ fontSize: 11, color: "#94A3B8", textTransform: "uppercase", letterSpacing: "1px" }}>
                  {card.label}
                </div>
                <div style={{ fontSize: 18, fontWeight: 800, color: "#FFFFFF", lineHeight: 1.3 }}>
                  {card.valor}
                </div>
              </div>
            ))}
          </div>
          <div style={{ position: "absolute", bottom: 16, left: 20, right: 20 }}>
            <div style={{ height: 1, background: "#1E293B", marginBottom: 8 }} />
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 9, color: "#94A3B8" }}>
              <span>Relatório de Desempenho — {segmentoLabel}</span>
              <span>Página 7 de {TOTAL_PAGINAS}</span>
              <span>{dataGeracao} {horaGeracao}</span>
            </div>
          </div>
        </div>

        {/* PLANO DE AÇÃO PLATAFORMA */}
        <div className="page" style={withPageBreak(false, { display: "flex", flexDirection: "column" })}>
          <PageHeader secao="Plano de Ação" />
          <SectionTitle secao="Plano de Ação" titulo="Plano de Ação Vellum IA" />
          {planoAcao.length > 0 ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {planoAcao.map((bloco) => (
                <div
                  key={bloco.categoria}
                  style={{
                    background: BG_SUBTLE,
                    borderRadius: "0 8px 8px 0",
                    borderLeft: `3px solid ${AZUL_PLATAFORMA}`,
                    padding: "14px 18px",
                  }}
                >
                  <div
                    style={{
                      fontSize: 10,
                      fontWeight: 700,
                      color: AZUL_PLATAFORMA,
                      letterSpacing: "1.5px",
                      marginBottom: 6,
                    }}
                  >
                    {bloco.categoria}
                  </div>
                  <p style={{ fontSize: 12, color: TEXT_SECONDARY, lineHeight: 1.6, marginBottom: 6 }}>
                    {bloco.texto}
                  </p>
                  <p style={{ fontSize: 12, color: TEXT_PRIMARY, lineHeight: 1.6 }}>
                    <strong>Recomendação:</strong> {bloco.recomendacao}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ fontSize: 13, color: TEXT_SECONDARY, lineHeight: 1.7, padding: "20px 0" }}>
              Operação sem alertas no período. Excelente desempenho.
            </p>
          )}
          <PageFooter pagina={8} />
        </div>

        {/* FINANCEIRO */}
        <div className="page" style={withPageBreak(false, { display: "flex", flexDirection: "column" })}>
          <PageHeader secao="Financeiro" />
          <SectionTitle secao="Financeiro" titulo="Resumo Financeiro" />
          {(() => {
            const pa = data.produtosAnalise;
            const pl = data.planosAnalise;
            const receitaServicos = data.receitaServicos;
            const receitaTotalFinanceiro =
              receitaServicos + pa.receitaProdutos + pl.receitaPlanos;

            return (
              <>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(2, 1fr)",
                    gap: 12,
                    marginBottom: 20,
                  }}
                >
                  {[
                    {
                      label: "Receita de Serviços",
                      valor: formatarMoeda(receitaServicos),
                      pct: pct(receitaServicos, receitaTotalFinanceiro),
                      cor: AZUL_PLATAFORMA,
                    },
                    {
                      label: "Receita de Produtos",
                      valor: formatarMoeda(pa.receitaProdutos),
                      pct: pct(pa.receitaProdutos, receitaTotalFinanceiro),
                      cor: "#22C55E",
                    },
                    {
                      label: "Receita de Planos",
                      valor: formatarMoeda(pl.receitaPlanos),
                      pct: pct(pl.receitaPlanos, receitaTotalFinanceiro),
                      cor: "#4F46E5",
                    },
                    {
                      label: "Receita Total",
                      valor: formatarMoeda(receitaTotalFinanceiro),
                      pct: "100.0",
                      cor: AZUL_PLATAFORMA,
                      destaque: true,
                    },
                  ].map((card) => (
                    <div
                      key={card.label}
                      style={{
                        background: card.destaque ? BG_SUBTLE : "#FFFFFF",
                        border: `1px solid ${BORDER_SEPARATOR}`,
                        borderRadius: 12,
                        padding: "16px 18px",
                        borderTop: `3px solid ${card.cor}`,
                      }}
                    >
                      <div style={{ fontSize: 10, color: TEXT_LABEL, fontWeight: 600, marginBottom: 6 }}>
                        {card.label}
                      </div>
                      <div
                        style={{
                          fontSize: card.destaque ? 22 : 18,
                          fontWeight: 800,
                          color: TEXT_PRIMARY,
                          letterSpacing: "-0.5px",
                        }}
                      >
                        {card.valor}
                      </div>
                      <div style={{ fontSize: 11, color: TEXT_TERTIARY, marginTop: 4 }}>
                        {card.pct}% do total
                      </div>
                    </div>
                  ))}
                </div>

                <div
                  style={{
                    fontSize: 12,
                    fontWeight: 600,
                    color: TEXT_PRIMARY,
                    marginBottom: 10,
                    borderLeft: `3px solid ${AZUL_PLATAFORMA}`,
                    paddingLeft: 10,
                  }}
                >
                  Serviços com maior receita
                </div>
                <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: 20 }}>
                  <thead>
                    <tr>
                      <th style={thStyle}>Serviço</th>
                      <th style={{ ...thStyle, textAlign: "right" }}>Receita</th>
                      <th style={{ ...thStyle, textAlign: "right" }}>Atendimentos</th>
                      <th style={{ ...thStyle, textAlign: "right" }}>Ticket médio</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.servicosPorReceita.slice(0, 10).map((s, i) => (
                      <tr key={s.nome} style={rowBg(i)}>
                        <td style={{ ...tdStyle, background: "transparent" }}>{truncar(s.nome, 40)}</td>
                        <td style={{ ...tdStyle, textAlign: "right", background: "transparent" }}>
                          {formatarMoeda(s.receita)}
                        </td>
                        <td style={{ ...tdStyle, textAlign: "right", background: "transparent" }}>{s.qtd}</td>
                        <td style={{ ...tdStyle, textAlign: "right", background: "transparent" }}>
                          {formatarMoeda(s.ticket)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div
                  style={{
                    fontSize: 12,
                    fontWeight: 600,
                    color: TEXT_PRIMARY,
                    marginBottom: 10,
                    borderLeft: `3px solid ${AZUL_PLATAFORMA}`,
                    paddingLeft: 10,
                  }}
                >
                  Produtos mais vendidos
                </div>
                <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: 20 }}>
                  <thead>
                    <tr>
                      <th style={thStyle}>Produto</th>
                      <th style={{ ...thStyle, textAlign: "right" }}>Qtd vendida</th>
                      <th style={{ ...thStyle, textAlign: "right" }}>Receita</th>
                      <th style={{ ...thStyle, textAlign: "right" }}>Ticket médio</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(pa.topProdutos.length > 0
                      ? pa.topProdutos
                      : [{ nome: "—", quantidade: 0, receita: 0 }]
                    ).map((p, i) => (
                      <tr key={`${p.nome}-${i}`} style={rowBg(i)}>
                        <td style={{ ...tdStyle, background: "transparent" }}>{p.nome}</td>
                        <td style={{ ...tdStyle, textAlign: "right", background: "transparent" }}>
                          {p.quantidade}
                        </td>
                        <td style={{ ...tdStyle, textAlign: "right", background: "transparent" }}>
                          {formatarMoeda(p.receita)}
                        </td>
                        <td style={{ ...tdStyle, textAlign: "right", background: "transparent" }}>
                          {formatarMoeda(p.quantidade > 0 ? p.receita / p.quantidade : 0)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div
                  style={{
                    fontSize: 12,
                    fontWeight: 600,
                    color: TEXT_PRIMARY,
                    marginBottom: 10,
                    borderLeft: `3px solid ${AZUL_PLATAFORMA}`,
                    paddingLeft: 10,
                  }}
                >
                  Planos
                </div>
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                  <thead>
                    <tr>
                      <th style={thStyle}>Plano</th>
                      <th style={{ ...thStyle, textAlign: "right" }}>Assinantes ativos</th>
                      <th style={{ ...thStyle, textAlign: "right" }}>Usos no período</th>
                      <th style={{ ...thStyle, textAlign: "right" }}>Receita</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(pl.topPlanos.length > 0
                      ? pl.topPlanos
                      : [{ nome: "—", assinantes: 0, usosPeriodo: 0, receita: 0 }]
                    ).map((p, i) => (
                      <tr key={`${p.nome}-${i}`} style={rowBg(i)}>
                        <td style={{ ...tdStyle, background: "transparent" }}>{p.nome}</td>
                        <td style={{ ...tdStyle, textAlign: "right", background: "transparent" }}>
                          {p.assinantes}
                        </td>
                        <td style={{ ...tdStyle, textAlign: "right", background: "transparent" }}>
                          {p.usosPeriodo}
                        </td>
                        <td style={{ ...tdStyle, textAlign: "right", background: "transparent" }}>
                          {formatarMoeda(p.receita)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            );
          })()}
          <PageFooter pagina={9} />
        </div>

        {/* CONCLUSÃO */}
        <div className="page" style={withPageBreak(true, { display: "flex", flexDirection: "column" })}>
          <PageHeader secao="Conclusão" />
          <SectionTitle secao="Conclusão" titulo="Síntese do Período" />
          <p
            style={{
              fontSize: 12,
              lineHeight: 1.7,
              color: TEXT_SECONDARY,
              marginBottom: 24,
              textAlign: "justify",
            }}
          >
            {conclusao}
          </p>

          <div style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 32 }}>
            {stats.taxaCancelamento > 20 ? (
              <div
                style={{
                  padding: "14px 18px",
                  background: "#FEF3C7",
                  border: `1px solid ${BORDER_DEFAULT}`,
                  borderLeft: "3px solid #D97706",
                  borderRadius: 8,
                  fontSize: 12,
                  color: TEXT_SECONDARY,
                }}
              >
                <strong>Atenção:</strong> taxa de cancelamento em{" "}
                {stats.taxaCancelamento.toFixed(1)}% — acima do limite recomendado de 20%.
              </div>
            ) : null}
            {stats.inadimplencia > 10 ? (
              <div
                style={{
                  padding: "14px 18px",
                  background: "#FEF2F2",
                  border: `1px solid ${BORDER_DEFAULT}`,
                  borderLeft: "3px solid #EF4444",
                  borderRadius: 8,
                  fontSize: 12,
                  color: TEXT_SECONDARY,
                }}
              >
                <strong>Atenção:</strong> inadimplência em {stats.inadimplencia.toFixed(1)}% —
                verifique pendências de pagamento.
              </div>
            ) : null}
            {stats.topServico ? (
              <div
                style={{
                  padding: "14px 18px",
                  background: "#EFF6FF",
                  border: `1px solid ${BORDER_DEFAULT}`,
                  borderLeft: `3px solid ${AZUL_PLATAFORMA}`,
                  borderRadius: 8,
                  fontSize: 12,
                  color: TEXT_SECONDARY,
                }}
              >
                <strong>Destaque:</strong> serviço mais realizado — {stats.topServico.nome} (
                {stats.topServico.pct}% do total).
              </div>
            ) : null}
          </div>

          <p
            style={{
              fontSize: 12,
              lineHeight: 1.7,
              color: TEXT_LABEL,
              marginBottom: 8,
              fontStyle: "italic",
            }}
          >
            Gerado automaticamente pelo Vellum IA com dados extraídos do período informado.
          </p>

          <div
            style={{
              position: "absolute",
              bottom: 0,
              left: 0,
              right: 0,
              height: 6,
              background: AZUL_PLATAFORMA,
            }}
          />

          <PageFooter pagina={10} />
        </div>
      </div>
    </div>,
    document.body,
  );
}
