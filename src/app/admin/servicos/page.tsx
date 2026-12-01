import { AdminPageShell } from "@/components/admin/admin-page-shell";
import { ServicosPlataformaTable } from "@/components/admin/servicos-plataforma-table";
import { Button } from "@/components/ui/button";
import { prisma } from "@/lib/prisma";

export default async function AdminServicosPage() {
  const servicos = await prisma.servicoPlataforma.findMany({
    orderBy: [{ ordem: "asc" }, { criadoEm: "desc" }],
    include: { _count: { select: { contratos: true } } },
  });

  return (
    <AdminPageShell
      title="Serviços"
      description="Vitrine de desenvolvimento sob demanda. Sem preço público."
      actions={
        <Button href="/admin/servicos/novo" className="shrink-0">
          Novo serviço
        </Button>
      }
    >
      <ServicosPlataformaTable
        servicos={servicos.map((s) => ({
          id: s.id,
          nome: s.nome,
          slug: s.slug,
          ativo: s.ativo,
          destaque: s.destaque,
          ordem: s.ordem,
          contratos: s._count.contratos,
        }))}
      />
    </AdminPageShell>
  );
}
