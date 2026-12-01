"use client";

import { alternarTemaPanel } from "@/actions/tenant/conta";
import {
  proximoTemaPanel,
  TEMA_PANEL_LABELS,
  type TemaPanel,
} from "@/lib/panel-theme";
import { useRouter } from "next/navigation";
import { useOptimistic, useTransition, type SVGProps } from "react";

type PanelThemeToggleProps = {
  tenantSlug: string;
  temaPanel: TemaPanel;
};

function IconSun(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      {...props}
    >
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
    </svg>
  );
}

function IconMoon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      {...props}
    >
      <path d="M12 3a7 7 0 1 0 9 9a9 9 0 1 1-9-9" />
    </svg>
  );
}

function IconDiamond(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      {...props}
    >
      <path d="M6 3h12l4 7l-10 13l-10-13z" />
    </svg>
  );
}

const ICONES: Record<TemaPanel, typeof IconSun> = {
  claro: IconSun,
  escuro: IconMoon,
  executivo: IconDiamond,
};

function applyTemaPanel(tema: TemaPanel) {
  document.documentElement.dataset.theme = tema;
  document.querySelector(".tenant-layout-root")?.setAttribute("data-theme", tema);
}

export function PanelThemeToggle({
  tenantSlug,
  temaPanel,
}: PanelThemeToggleProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [optimisticTema, setOptimisticTema] = useOptimistic(temaPanel);

  const Icon = ICONES[optimisticTema];
  const label = TEMA_PANEL_LABELS[optimisticTema];

  function handleClick() {
    const nextTema = proximoTemaPanel(optimisticTema);

    startTransition(async () => {
      setOptimisticTema(nextTema);
      applyTemaPanel(nextTema);

      const result = await alternarTemaPanel(tenantSlug, nextTema);

      if (!result.success) {
        applyTemaPanel(temaPanel);
        router.refresh();
      }
    });
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={isPending}
      title={`Tema: ${label}`}
      aria-label={`Tema: ${label}. Clique para alternar.`}
      className="inline-flex cursor-pointer items-center justify-center rounded-lg p-2 transition-colors hover:bg-concreto/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-luz-servico/40 disabled:opacity-60"
      style={{ color: "var(--color-text-secondary)" }}
      onMouseEnter={(event) => {
        event.currentTarget.style.color = "var(--color-text-primary)";
      }}
      onMouseLeave={(event) => {
        event.currentTarget.style.color = "var(--color-text-secondary)";
      }}
    >
      <Icon style={{ width: 20, height: 20 }} />
    </button>
  );
}
