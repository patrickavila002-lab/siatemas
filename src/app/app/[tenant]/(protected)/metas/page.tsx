import { MetasView } from "@/components/tenant/metas-view";
import { requireTenantUser } from "@/lib/auth-guards";
import { getHistoricoMetas, getMetaAtiva, ritmoDiario } from "@/lib/metas-caixinha";
import { prisma } from "@/lib/prisma";
import { resolveQueryScope } from "@/lib/unidade-scope";

type MetasPageProps = {
  params: Promise<{ tenant: string }>;
};

export default async function MetasPage({ params }: MetasPageProps) {
  const { tenant } = await params;
  const { account } = await requireTenantUser(tenant);
  const { unidadeId } = await resolveQueryScope(account.id);
  const unidade = unidadeId
    ? await prisma.unidade.findFirst({
        where: { id: unidadeId, accountId: account.id },
        select: { id: true, diagnosticoRespostas: true, nicho: true, subSegmento: true },
      })
    : null;

  if (!unidade) {
    return <MetasView tenantSlug={tenant} meta={null} historico={[]} ritmoDiario={0} />;
  }

  const [meta, historico, ritmo, servicos] = await Promise.all([
    getMetaAtiva(unidade.id, unidade.diagnosticoRespostas),
    getHistoricoMetas(unidade.id),
    ritmoDiario(unidade.id, unidade.diagnosticoRespostas),
    prisma.servico.findMany({
      where: { unidadeId: unidade.id, ativo: true, tipo: "PADRAO" },
      orderBy: { nome: "asc" },
      select: { id: true, nome: true },
    }),
  ]);

  return (
    <MetasView
      tenantSlug={tenant}
      meta={meta}
      historico={historico}
      ritmoDiario={ritmo}
      nicho={unidade.nicho}
      subSegmento={unidade.subSegmento}
      servicos={servicos}
    />
  );
}
