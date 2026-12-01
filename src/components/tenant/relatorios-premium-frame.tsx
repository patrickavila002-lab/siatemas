import { cn } from "@/lib/cn";
import type { ReactNode } from "react";

type RelatoriosPremiumFrameProps = {
  children: ReactNode;
  className?: string;
};

export function RelatoriosPremiumFrame({
  children,
  className,
}: RelatoriosPremiumFrameProps) {
  return (
    <div
      className={cn("relatorios-premium-frame", className)}
      data-accent-context="financeiro"
    >
      <div className="relatorios-premium-frame__accent" aria-hidden />
      <div className="relatorios-premium-frame__atmosphere" aria-hidden>
        <div className="relatorios-premium-frame__grid" />
        <div className="relatorios-premium-frame__chart-lines" />
        <div className="relatorios-premium-frame__nodes" />
        <div className="relatorios-premium-frame__glow" />
        <div className="relatorios-premium-frame__sheen" />
      </div>
      <div className="relatorios-premium-frame__content">{children}</div>
    </div>
  );
}
