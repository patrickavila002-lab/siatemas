"use client";

import { AdminCard } from "@/components/admin/admin-page-shell";
import { formatarMoeda } from "@/lib/format";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type DashboardData = {
  mrr: number;
  receitaMes: number;
  receitaNicho: number;
  receitaFerramentas: number;
  receitaServicos: number;
  ticketMedio: number;
  churnMes: number;
  taxaConversao: number;
  conversoesMes: number;
  trialsAtivos: number;
  pagantesAtivos: number;
  grafico: Array<{ mes: string; receita: number }>;
  mesLabel: string;
};

function KpiLink({
  label,
  value,
  hint,
  href,
  tone,
}: {
  label: string;
  value: string;
  hint?: string;
  href: string;
  tone?: "default" | "success" | "warn" | "info";
}) {
  const toneClass =
    tone === "success"
      ? "text-emerald-600"
      : tone === "warn"
        ? "text-amber-600"
        : tone === "info"
          ? "text-[var(--color-accent)]"
          : "text-foreground";
  return (
    <Link href={href} className="group block">
      <AdminCard className="relative h-full p-5 transition group-hover:border-[var(--color-accent)]/40 group-hover:shadow-md">
        <p className="text-[15px] font-medium text-muted">{label}</p>
        <p className={`mt-2 font-display text-2xl font-bold ${toneClass}`}>
          {value}
        </p>
        {hint ? <p className="mt-1 text-sm text-muted">{hint}</p> : null}
        <ArrowRight
          aria-hidden
          className="absolute bottom-4 right-4 h-3.5 w-3.5 text-muted opacity-0 transition group-hover:translate-x-0.5 group-hover:opacity-100"
        />
      </AdminCard>
    </Link>
  );
}

export function AdminFinanceiroDashboard({ data }: { data: DashboardData }) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiLink
          label="MRR"
          value={formatarMoeda(data.mrr)}
          hint="Assinaturas ativas (sem cortesia)"
          href="/admin/dashboard/mrr"
          tone="success"
        />
        <KpiLink
          label="Receita do mês"
          value={formatarMoeda(data.receitaMes)}
          hint={data.mesLabel}
          href="/admin/financeiro/transacoes?status=pago"
          tone="success"
        />
        <KpiLink
          label="Ferramentas (mês)"
          value={formatarMoeda(data.receitaFerramentas)}
          href="/admin/financeiro/transacoes?tipo=FERRAMENTA&status=pago"
          tone="info"
        />
        <KpiLink
          label="Serviços (mês)"
          value={formatarMoeda(data.receitaServicos)}
          href="/admin/financeiro/transacoes?tipo=SERVICO&status=pago"
          tone="info"
        />
        <KpiLink
          label="Ticket médio"
          value={formatarMoeda(data.ticketMedio)}
          hint={`${data.pagantesAtivos} contas pagantes`}
          href="/admin/dashboard/ticket-medio"
        />
        <KpiLink
          label="Churn (mês)"
          value={String(data.churnMes)}
          hint="Assinaturas canceladas"
          href="/admin/dashboard/cancelados"
          tone="warn"
        />
        <KpiLink
          label="Conversão trial → pagante"
          value={`${data.taxaConversao.toFixed(1)}%`}
          hint={`${data.conversoesMes} conversões · ${data.trialsAtivos} trials`}
          href="/admin/dashboard/conversao"
          tone="info"
        />
        <KpiLink
          label="Nicho (mês)"
          value={formatarMoeda(data.receitaNicho)}
          href="/admin/financeiro/transacoes?tipo=NICHO&status=pago"
          tone="info"
        />
      </div>

      <AdminCard static className="p-5">
        <h2 className="mb-4 text-lg font-semibold text-foreground">
          Receita — últimos 12 meses
        </h2>
        <div className="h-[280px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data.grafico} margin={{ top: 8, right: 8, left: 0, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="mes" tick={{ fontSize: 14, fill: "var(--aco)" }} />
              <YAxis
                tick={{ fontSize: 14, fill: "var(--aco)" }}
                tickFormatter={(value: number) => formatarMoeda(value)}
              />
              <Tooltip
                formatter={(value) => formatarMoeda(Number(value))}
                contentStyle={{
                  background: "var(--surface)",
                  border: "1px solid var(--border)",
                  borderRadius: "0.75rem",
                }}
              />
              <Line
                type="monotone"
                dataKey="receita"
                name="Receita"
                stroke="#667491"
                strokeWidth={2.5}
                dot={{ r: 3 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </AdminCard>
    </div>
  );
}
