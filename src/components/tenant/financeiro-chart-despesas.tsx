"use client";

import styles from "@/components/tenant/financeiro.module.css";
import { getFinanceiroStripeStyle } from "@/lib/financeiro-stripe-visual";
import { cn } from "@/lib/cn";
import {
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { formatarMoeda } from "@/lib/format";

const CORES = [
  "#d4a04e",
  "#c45c3a",
  "#6b8e6b",
  "#5b7a9d",
  "#9b6b9b",
  "#8b7355",
  "#4a7c8c",
  "#b8860b",
];

type FinanceiroChartDespesasProps = {
  dados: Array<{ grupo: string; valor: number }>;
};

export function FinanceiroChartDespesas({ dados }: FinanceiroChartDespesasProps) {
  if (dados.length === 0) {
    return null;
  }

  return (
    <div
      className={cn(styles.stripeCard, styles.chartCard)}
      style={getFinanceiroStripeStyle("despesa")}
    >
      <h3 className="mb-4 text-sm font-semibold text-foreground">
        Despesas por categoria
      </h3>
      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={dados}
              dataKey="valor"
              nameKey="grupo"
              cx="50%"
              cy="50%"
              outerRadius={100}
              label={(props) => {
                const entry = props as { grupo?: string; percent?: number };
                return `${entry.grupo ?? ""} (${((entry.percent ?? 0) * 100).toFixed(0)}%)`;
              }}
              labelLine={false}
            >
              {dados.map((_, index) => (
                <Cell key={index} fill={CORES[index % CORES.length]} />
              ))}
            </Pie>
            <Tooltip formatter={(value) => formatarMoeda(Number(value))} />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
