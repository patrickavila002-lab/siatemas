import { AdminContasNav } from "@/components/admin/admin-contas-nav";
import { AdminPageShell } from "@/components/admin/admin-page-shell";
import { PlanosLista } from "@/components/admin/planos-lista";
import { Button } from "@/components/ui/button";
import { requireSuperAdmin } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";

export default async function AdminPlanosPage() {
  await requireSuperAdmin();

  const planos = await prisma.plan.findMany({
    orderBy: { preco: "asc" },
  });

  const planosSerializados = planos.map((plano) => ({
    id: plano.id,
    nome: plano.nome,
    preco: plano.preco.toString(),
    descricao: plano.descricao,
    maxUnidades: plano.maxUnidades,
    temDominioCustom: plano.temDominioCustom,
    temCrmWhatsapp: plano.temCrmWhatsapp,
    destaque: plano.destaque,
    features: plano.features,
    ativo: plano.ativo,
    oculto: plano.oculto,
  }));

  return (
    <AdminPageShell
      title="Planos"
      description="Planos disponíveis para novos clientes."
      actions={
        <Button href="/admin/planos/novo" className="shrink-0">
          Novo plano
        </Button>
      }
    >
      <AdminContasNav pathname="/admin/planos" />
      <PlanosLista planos={planosSerializados} />
    </AdminPageShell>
  );
}
