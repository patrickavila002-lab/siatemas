import { prisma } from "@/lib/prisma";

const MES_LABEL = [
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

export type MrrSerieMensal = {
  chave: string;
  label: string;
  valor: number;
};

/**
 * Série mensal do MRR dos últimos 12 meses, baseada em PaymentAttempts
 * acreditadas (ASSINATURA / RENOVACAO / UPGRADE).
 *
 * Retorna sempre 12 pontos (meses sem entrada aparecem com valor 0), do mais
 * antigo ao mais recente.
 */
export async function calcularMrrSerie12Meses(): Promise<MrrSerieMensal[]> {
  const agora = new Date();
  const inicio = new Date(
    agora.getFullYear(),
    agora.getMonth() - 11,
    1,
    0,
    0,
    0,
    0,
  );

  const attempts = await prisma.paymentAttempt.findMany({
    where: {
      status: "ACREDITADO",
      motivo: { in: ["ASSINATURA", "RENOVACAO", "UPGRADE"] },
      atualizadaEm: { gte: inicio },
    },
    select: { valor: true, atualizadaEm: true },
  });

  const buckets = new Map<string, number>();
  for (let i = 0; i < 12; i++) {
    const d = new Date(agora.getFullYear(), agora.getMonth() - 11 + i, 1);
    buckets.set(
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`,
      0,
    );
  }

  for (const attempt of attempts) {
    const d = attempt.atualizadaEm;
    const chave = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    if (buckets.has(chave)) {
      buckets.set(chave, (buckets.get(chave) ?? 0) + Number(attempt.valor));
    }
  }

  return [...buckets.entries()].map(([chave, valor]) => {
    const [ano, mes] = chave.split("-");
    const label = `${MES_LABEL[Number(mes) - 1]}/${ano.slice(2)}`;
    return { chave, label, valor };
  });
}

export type AlertaAdmin = {
  id: string;
  tipo: "trial" | "saque" | "chamado" | "pagamento";
  mensagem: string;
  href: string;
  gravidade: "info" | "warn" | "danger";
};

/**
 * Alertas visíveis no topo do dashboard admin. Cada alerta é um link direto
 * para a tela onde a ação pode ser executada.
 */
export async function carregarAlertasAdmin(): Promise<AlertaAdmin[]> {
  const agora = new Date();
  const hojeInicio = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
  const amanhaInicio = new Date(hojeInicio.getTime() + 24 * 60 * 60 * 1000);
  const dois_dias_atras = new Date(agora.getTime() - 48 * 60 * 60 * 1000);

  const [
    trialsVencendoHoje,
    saquesPendentes,
    chamadosParados,
    pagamentosFalhandoUltimas24h,
  ] = await Promise.all([
    prisma.account.count({
      where: {
        isDemo: false,
        status: "TRIAL",
        trialExpiraEm: { gte: hojeInicio, lt: amanhaInicio },
      },
    }),
    prisma.saque.count({ where: { status: "SOLICITADO" } }),
    prisma.chamado.count({
      where: {
        status: { in: ["ABERTO", "EM_ATENDIMENTO"] },
        criadoEm: { lt: dois_dias_atras },
      },
    }),
    prisma.paymentAttempt.count({
      where: {
        status: { in: ["EXPIRADO", "RECUSADO"] },
        atualizadaEm: {
          gte: new Date(agora.getTime() - 24 * 60 * 60 * 1000),
        },
      },
    }),
  ]);

  const alertas: AlertaAdmin[] = [];

  if (trialsVencendoHoje > 0) {
    alertas.push({
      id: "trial",
      tipo: "trial",
      mensagem: `${trialsVencendoHoje} trial${trialsVencendoHoje === 1 ? "" : "s"} vence${trialsVencendoHoje === 1 ? "" : "m"} hoje`,
      href: "/admin/dashboard/trials?filtro=vencendo",
      gravidade: trialsVencendoHoje > 5 ? "danger" : "warn",
    });
  }

  if (saquesPendentes > 0) {
    alertas.push({
      id: "saque",
      tipo: "saque",
      mensagem: `${saquesPendentes} saque${saquesPendentes === 1 ? "" : "s"} pendente${saquesPendentes === 1 ? "" : "s"}`,
      href: "/admin/financeiro/saques",
      gravidade: "warn",
    });
  }

  if (chamadosParados > 0) {
    alertas.push({
      id: "chamado",
      tipo: "chamado",
      mensagem: `${chamadosParados} chamado${chamadosParados === 1 ? "" : "s"} aberto${chamadosParados === 1 ? "" : "s"} há +48h`,
      href: "/admin/chamados",
      gravidade: chamadosParados > 3 ? "danger" : "warn",
    });
  }

  if (pagamentosFalhandoUltimas24h > 0) {
    alertas.push({
      id: "pagamento",
      tipo: "pagamento",
      mensagem: `${pagamentosFalhandoUltimas24h} pagamento${pagamentosFalhandoUltimas24h === 1 ? "" : "s"} falharam nas últimas 24h`,
      href: "/admin/financeiro/transacoes?status=recusada",
      gravidade: "danger",
    });
  }

  return alertas;
}
