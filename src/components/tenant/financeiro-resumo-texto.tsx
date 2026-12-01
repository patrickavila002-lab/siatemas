"use client";

import styles from "@/components/tenant/financeiro.module.css";
import { getFinanceiroStripeStyle } from "@/lib/financeiro-stripe-visual";
import { Sparkles } from "lucide-react";
import { cn } from "@/lib/cn";
import type { ReactNode } from "react";

type FinanceiroResumoTextoProps = {
  texto: string;
};

function formatarResumoTexto(texto: string): ReactNode[] {
  const parts = texto.split(/(R\$\s?[\d.,]+|\d+(?:[.,]\d+)?%)/g);

  return parts.map((part, index) => {
    if (/^R\$/.test(part) || /%$/.test(part)) {
      return (
        <strong key={index} className="font-semibold text-foreground">
          {part}
        </strong>
      );
    }

    return part;
  });
}

export function FinanceiroResumoTexto({ texto }: FinanceiroResumoTextoProps) {
  return (
    <div
      className={cn(styles.stripeCard, styles.resumoTextoCard)}
      style={getFinanceiroStripeStyle("atencao")}
    >
      <div className={styles.resumoTextoIcon}>
        <Sparkles className="h-5 w-5" strokeWidth={1.75} />
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="text-base font-bold text-foreground">Resumo do período</h3>
        <p className="mt-2 text-base leading-relaxed text-aco">
          {formatarResumoTexto(texto)}
        </p>
      </div>
    </div>
  );
}
