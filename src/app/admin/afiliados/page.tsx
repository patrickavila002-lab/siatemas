import { AdminAfiliadosOverview } from "@/components/admin/admin-afiliados-overview";
import { AdminPageShell } from "@/components/admin/admin-page-shell";
import { requireSuperAdmin } from "@/lib/auth-guards";
import { carregarAfiliadosOverview } from "@/lib/admin-afiliados-overview";

export default async function AdminAfiliadosPage() {
  await requireSuperAdmin();
  const overview = await carregarAfiliadosOverview();

  return (
    <AdminPageShell
      title="Afiliados"
      description="Painel premium — indicadores, gráficos, busca e ações operacionais."
    >
      <AdminAfiliadosOverview overview={overview} />
    </AdminPageShell>
  );
}
