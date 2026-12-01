import { cn } from "@/lib/cn";
import Link from "next/link";

const ABAS = [
  { href: "/admin/contas", label: "Contas", match: ["/admin/contas", "/admin/clientes"] },
  { href: "/admin/dominios", label: "Domínios", match: ["/admin/dominios"] },
  { href: "/admin/pacotes", label: "Pacotes", match: ["/admin/pacotes"] },
  { href: "/admin/planos", label: "Planos", match: ["/admin/planos"] },
] as const;

/**
 * Barra de abas do módulo "Contas" (era "Soluções").
 * Todas as views compartilham o mesmo grupo do sidebar; a navegação de contexto
 * (aba ativa) fica aqui na página para não poluir o sidebar com sub-itens.
 */
export function AdminContasNav({ pathname }: { pathname: string }) {
  return (
    <nav
      className="mb-6 flex flex-wrap gap-2"
      aria-label="Seções de Contas"
    >
      {ABAS.map((aba) => {
        const active = aba.match.some(
          (m) => pathname === m || pathname.startsWith(`${m}/`),
        );
        return (
          <Link
            key={aba.href}
            href={aba.href}
            className={cn(
              "rounded-full px-4 py-2 text-[15px] font-medium",
              active
                ? "bg-[#667491] text-white"
                : "bg-foreground/[0.04] text-foreground hover:bg-foreground/[0.08]",
            )}
          >
            {aba.label}
          </Link>
        );
      })}
    </nav>
  );
}
