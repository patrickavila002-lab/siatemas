"use client";

import styles from "@/components/tenant/financeiro.module.css";
import { getFinanceiroStripeStyle } from "@/lib/financeiro-stripe-visual";
import { cn } from "@/lib/cn";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatarMoeda } from "@/lib/format";

type FinanceiroChartReceitaProfissionalProps = {
  dados: Array<{ nome: string; receita: number }>;
};

export function FinanceiroChartReceitaProfissional({
  dados,
}: FinanceiroChartReceitaProfissionalProps) {
  if (dados.length === 0) {
    return null;
  }

  return (
    <div
      className={cn(styles.stripeCard, styles.chartCard)}
      style={getFinanceiroStripeStyle("receita")}
    >
      <h3 className="mb-4 text-sm font-semibold text-foreground">
        Receita por profissional
      </h3>
      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={dados}
            layout="vertical"
            margin={{ top: 8, right: 8, left: 8, bottom: 0 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.06)" />
            <XAxis
              type="number"
              tick={{ fontSize: 12 }}
              tickFormatter={(value) =>
                formatarMoeda(value).replace("R$", "R$ ").slice(0, 10)
              }
            />
            <YAxis
              type="category"
              dataKey="nome"
              tick={{ fontSize: 12 }}
              width={100}
            />
            <Tooltip formatter={(value) => formatarMoeda(Number(value))} />
            <Bar dataKey="receita" name="Receita" fill="#d4a04e" radius={[0, 4, 4, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
