"use client";

import { cn } from "@/lib/cn";
import type { ComponentProps } from "react";

type TenantFilterPillProps = ComponentProps<"button"> & {
  active?: boolean;
};

export function TenantFilterPill({
  active = false,
  className,
  children,
  type = "button",
  ...props
}: TenantFilterPillProps) {
  return (
    <button
      type={type}
      className={cn(
        "rounded-xl px-4 py-2 text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-luz-servico/40 focus-visible:ring-offset-2 focus-visible:ring-offset-surface",
        active
          ? "bg-[color-mix(in_srgb,var(--foreground)_8%,transparent)] font-semibold text-foreground ring-1 ring-[color-mix(in_srgb,var(--foreground)_18%,transparent)]"
          : "bg-surface text-aco hover:bg-concreto/[0.06] hover:text-foreground",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}
