import { AdminPageShell } from "@/components/admin/admin-page-shell";
import { FerramentasTable } from "@/components/admin/ferramentas-table";
import { Button } from "@/components/ui/button";
import { prisma } from "@/lib/prisma";

export default async function AdminFerramentasPage() {
  const ferramentas = await prisma.ferramenta.findMany({
    orderBy: { criadoEm: "desc" },
    include: {
      _count: {
        select: { compras: { where: { status: "PAGO" } } },
      },
    },
  });

  return (
    <AdminPageShell
      title="Ferramentas"
      description="Produtos digitais vendidos avulso — apps, templates, materiais e plugins."
      actions={
        <Button href="/admin/ferramentas/nova" className="shrink-0">
          Nova ferramenta
        </Button>
      }
    >
      <FerramentasTable
        ferramentas={ferramentas.map((f) => ({
          id: f.id,
          nome: f.nome,
          slug: f.slug,
          preco: f.preco.toString(),
          ativa: f.ativa,
          totalVendas: f._count.compras,
          categoria: f.categoria,
          statusPublicacao: f.statusPublicacao,
          badge: f.badge,
        }))}
      />
    </AdminPageShell>
  );
}
