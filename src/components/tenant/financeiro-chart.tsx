"use client";

import styles from "@/components/tenant/financeiro.module.css";
import { getFinanceiroStripeStyle } from "@/lib/financeiro-stripe-visual";
import { cn } from "@/lib/cn";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatarMoeda } from "@/lib/format";

type FinanceiroChartProps = {
  dados: Array<{ mes: string; receita: number; despesa: number }>;
};

export function FinanceiroChart({ dados }: FinanceiroChartProps) {
  return (
    <div
      className={cn(styles.stripeCard, styles.chartCard)}
      style={getFinanceiroStripeStyle("info")}
    >
      <h3 className="mb-5 text-lg font-bold tracking-tight text-foreground">
        Receita × Despesa — últimos 6 meses
      </h3>
      <div className="h-[280px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={dados}
            margin={{ top: 8, right: 8, left: 0, bottom: 8 }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="color-mix(in srgb, var(--concreto) 12%, transparent)"
            />
            <XAxis
              dataKey="mes"
              tick={{ fontSize: 14, fill: "var(--aco)" }}
            />
            <YAxis
              tick={{ fontSize: 14, fill: "var(--aco)" }}
              tickFormatter={(value) =>
                formatarMoeda(value).replace("R$", "R$ ").slice(0, 8)
              }
            />
            <Tooltip
              formatter={(value) => formatarMoeda(Number(value))}
              contentStyle={{
                background: "var(--surface)",
                border: "1px solid var(--border)",
                borderRadius: "0.75rem",
                color: "var(--foreground)",
              }}
              labelStyle={{ color: "var(--foreground)" }}
            />
            <Legend
              verticalAlign="bottom"
              align="center"
              wrapperStyle={{ paddingTop: "1rem", fontSize: "1rem" }}
            />
            <Bar
              dataKey="receita"
              name="Receita"
              fill="var(--fin-receita)"
              radius={[4, 4, 0, 0]}
            />
            <Bar
              dataKey="despesa"
              name="Despesa"
              fill="var(--fin-despesa)"
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
