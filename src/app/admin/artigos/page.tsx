import { ArtigosLista } from "@/components/admin/artigos-lista";
import { AdminPageShell } from "@/components/admin/admin-page-shell";
import { Button } from "@/components/ui/button";
import { publicarArtigosAgendadosVencidos } from "@/lib/artigos-server";
import { prisma } from "@/lib/prisma";
import { quizzesPorArtigo } from "@/lib/quiz-funil";

export default async function AdminArtigosPage() {
  await publicarArtigosAgendadosVencidos();

  const [artigos, quizzes] = await Promise.all([
    prisma.artigo.findMany({
    orderBy: { atualizadoEm: "desc" },
    select: {
      id: true,
      titulo: true,
      slug: true,
      categoria: true,
      status: true,
      publicadoEm: true,
      agendadoPara: true,
      atualizadoEm: true,
      visualizacoes: true,
    },
    }),
    quizzesPorArtigo(),
  ]);

  return (
    <AdminPageShell
      title="Artigos"
      description="Blog público em /artigos — conteúdo para SEO e atração de clientes."
      actions={
        <Button href="/admin/artigos/novo" className="shrink-0">
          Novo artigo
        </Button>
      }
    >
      <ArtigosLista
        artigos={artigos.map((artigo) => ({
          ...artigo,
          publicadoEm: artigo.publicadoEm?.toISOString() ?? null,
          agendadoPara: artigo.agendadoPara?.toISOString() ?? null,
          atualizadoEm: artigo.atualizadoEm.toISOString(),
          quizzes: quizzes.get(artigo.slug) ?? 0,
        }))}
      />
    </AdminPageShell>
  );
}
