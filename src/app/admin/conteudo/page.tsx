import { AdminAprendizadoLista } from "@/components/admin/admin-aprendizado-lista";
import { AdminAprendizadoNichoTabs } from "@/components/admin/admin-aprendizado-nicho-tabs";
import { AdminCard, AdminPageShell } from "@/components/admin/admin-page-shell";
import { Button } from "@/components/ui/button";
import {
  hrefAdminAprendizadoNovo,
  isAprendizadoNichoAberto,
  isLearningPainelValue,
} from "@/lib/learning-paineis";
import { isNichoValue, type NichoValue } from "@/lib/nicho";
import { prisma } from "@/lib/prisma";

type Props = {
  searchParams: Promise<{ painel?: string; nicho?: string; busca?: string }>;
};

export default async function AdminConteudoPage({ searchParams }: Props) {
  const { painel, nicho: nichoParam, busca } = await searchParams;
  const painelFiltro = painel && isLearningPainelValue(painel) ? painel : null;
  const nichoAtivo: NichoValue = isNichoValue(nichoParam)
    ? nichoParam
    : "BARBEARIA";
  const emBreve = !isAprendizadoNichoAberto(nichoAtivo);

  const modulos = emBreve
    ? []
    : await prisma.learningModule.findMany({
        where: {
          nicho: nichoAtivo,
          ...(painelFiltro ? { painel: painelFiltro } : {}),
          ...(busca
            ? { titulo: { contains: busca, mode: "insensitive" } }
            : {}),
        },
        orderBy: [{ painel: "asc" }, { ordem: "asc" }],
        include: { _count: { select: { videos: true } } },
      });

  const modulosSerializados = modulos.map((modulo) => ({
    id: modulo.id,
    titulo: modulo.titulo,
    painel: modulo.painel,
    ativo: modulo.ativo,
    ordem: modulo.ordem,
    totalVideos: modulo._count.videos,
  }));

  return (
    <AdminPageShell
      title="Conteúdo"
      description="Módulos e vídeos de aprendizado exibidos em cada painel."
      actions={
        emBreve ? undefined : (
          <Button
            href={hrefAdminAprendizadoNovo(nichoAtivo)}
            className="shrink-0"
          >
            Novo módulo
          </Button>
        )
      }
    >
      <AdminAprendizadoNichoTabs
        nichoAtivo={nichoAtivo}
        painel={painelFiltro}
      />
      <AdminCard static className="p-5">
        {emBreve ? (
          <p className="py-8 text-center text-sm text-muted">Em breve</p>
        ) : (
          <AdminAprendizadoLista
            modulos={modulosSerializados}
            painelAtivo={painelFiltro}
            nichoAtivo={nichoAtivo}
            buscaInicial={busca ?? ""}
          />
        )}
      </AdminCard>
    </AdminPageShell>
  );
}
