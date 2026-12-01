import { AdminFinanceiroDashboard } from "@/components/admin/admin-financeiro-dashboard";
import { AdminPageShell } from "@/components/admin/admin-page-shell";
import { carregarDashboardFinanceiroAdmin } from "@/lib/admin-financeiro";
import { requireSuperAdmin } from "@/lib/auth-guards";
import Link from "next/link";
import { Gift } from "lucide-react";

export default async function AdminFinanceiroPage() {
  await requireSuperAdmin();
  const data = await carregarDashboardFinanceiroAdmin();

  return (
    <AdminPageShell
      title="Financeiro"
      description="Receita de soluções, ferramentas e serviços em um só lugar."
      actions={
        <Link
          href="/admin/financeiro/cortesias"
          className="inline-flex items-center gap-2 rounded-xl bg-[#667491] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#2456d1]"
        >
          <Gift className="h-4 w-4" />
          Dar cortesia
        </Link>
      }
    >
      <AdminFinanceiroDashboard data={data} />
    </AdminPageShell>
  );
}
