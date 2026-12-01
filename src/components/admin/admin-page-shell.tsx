import { cn } from "@/lib/cn";
import type { ComponentProps, ReactNode } from "react";

type AdminPageShellProps = {
  title: string;
  description?: string;
  eyebrow?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
};

/**
 * Moldura coral + header padronizado do painel Admin (Control Center).
 * Um por tela. Conteúdo interno usa AdminCard.
 */
export function AdminPageShell({
  title,
  description,
  eyebrow,
  actions,
  children,
  className,
}: AdminPageShellProps) {
  return (
    <section className={cn("admin-page-card", className)}>
      <header className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          {eyebrow ? (
            <p className="mb-1 text-xs font-medium uppercase tracking-widest text-muted">
              {eyebrow}
            </p>
          ) : null}
          <h1 className="font-display text-3xl font-bold text-foreground">
            {title}
          </h1>
          {description ? (
            <p className="mt-1.5 max-w-2xl text-[15px] text-muted">
              {description}
            </p>
          ) : null}
        </div>
        {actions ? <div className="shrink-0">{actions}</div> : null}
      </header>
      {children}
    </section>
  );
}

type AdminCardProps = ComponentProps<"div"> & {
  /** Sem glow no hover (formulários, blocos estáticos). */
  static?: boolean;
};

export function AdminCard({
  className,
  static: isStatic = false,
  children,
  ...props
}: AdminCardProps) {
  return (
    <div
      className={cn("admin-card", isStatic && "admin-card--static", className)}
      {...props}
    >
      {children}
    </div>
  );
}
