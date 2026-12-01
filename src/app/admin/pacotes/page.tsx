import { AdminContasNav } from "@/components/admin/admin-contas-nav";
import { AdminPageShell } from "@/components/admin/admin-page-shell";
import { PacotesLista } from "@/components/admin/pacotes-lista";
import { Button } from "@/components/ui/button";
import { requireSuperAdmin } from "@/lib/auth-guards";
import type { TipoPacoteValue } from "@/lib/validations/pacote";
import { prisma } from "@/lib/prisma";

export default async function AdminPacotesPage() {
  await requireSuperAdmin();

  const pacotes = await prisma.pacote.findMany({
    orderBy: [{ tipo: "asc" }, { nome: "asc" }],
  });

  const pacotesSerializados = pacotes.map((pacote) => ({
    id: pacote.id,
    nome: pacote.nome,
    descricao: pacote.descricao,
    tipo: pacote.tipo as TipoPacoteValue,
    preco: pacote.preco.toString(),
    ativo: pacote.ativo,
  }));

  return (
    <AdminPageShell
      title="Pacotes"
      description="Temas, paletas, unidades e domínio à venda."
      actions={
        <Button href="/admin/pacotes/novo" className="shrink-0">
          Novo pacote
        </Button>
      }
    >
      <AdminContasNav pathname="/admin/pacotes" />
      <PacotesLista pacotes={pacotesSerializados} />
    </AdminPageShell>
  );
}
