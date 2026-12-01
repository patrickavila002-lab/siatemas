import { cn } from "@/lib/cn";
import {
  APRENDIZADO_NICHO_TABS,
  hrefAdminAprendizado,
  isAprendizadoNichoAberto,
  type LearningPainelValue,
} from "@/lib/learning-paineis";
import type { NichoValue } from "@/lib/nicho";
import Link from "next/link";

type AdminAprendizadoNichoTabsProps = {
  nichoAtivo: NichoValue;
  painel: LearningPainelValue | null;
};

export function AdminAprendizadoNichoTabs({
  nichoAtivo,
  painel,
}: AdminAprendizadoNichoTabsProps) {
  return (
    <nav
      className="mb-5 flex gap-1 overflow-x-auto border-b border-border"
      aria-label="Nicho do conteúdo"
    >
      {APRENDIZADO_NICHO_TABS.map((tab) => {
        const href = hrefAdminAprendizado({
          nicho: tab.value,
          painel: isAprendizadoNichoAberto(tab.value) ? painel : null,
        });
        const ativo = nichoAtivo === tab.value;
        return (
          <Link
            key={tab.value}
            href={href}
            className={cn(
              "flex items-center border-b-2 px-4 py-3 text-sm font-medium whitespace-nowrap transition-colors",
              ativo
                ? "border-[#667491] text-[#667491]"
                : "border-transparent text-muted hover:text-foreground",
            )}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
