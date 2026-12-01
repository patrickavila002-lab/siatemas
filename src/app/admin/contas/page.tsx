import { AdminClientesShell } from "@/components/admin/admin-clientes-shell";
import { AdminContasNav } from "@/components/admin/admin-contas-nav";
import { AdminPageShell } from "@/components/admin/admin-page-shell";
import {
  AccountStatus,
  SubscriptionStatus,
  type Prisma,
} from "@/generated/prisma/client";
import {
  ETAPAS_ATIVACAO,
  ETAPA_ATIVACAO_LABEL,
  obterAtivacaoEmLote,
} from "@/lib/admin/ativacao-conta";
import { requireSuperAdmin } from "@/lib/auth-guards";
import { valorMensalConta } from "@/lib/conta-valor";
import { prisma } from "@/lib/prisma";

function diasAtras(dias: number) {
  return new Date(Date.now() - dias * 24 * 60 * 60 * 1000);
}

type Props = { searchParams: Promise<{ status?: string; busca?: string }> };

export default async function AdminContasPage({ searchParams }: Props) {
  await requireSuperAdmin();
  const { status, busca } = await searchParams;

  // Demo do contato frio mora em /admin/prospeccao/contato-frio, não na lista de contas.
  const where: Prisma.AccountWhereInput = { isDemo: false };
  if (status && status !== "todos") {
    where.status = status as AccountStatus;
  }
  if (busca) {
    where.OR = [
      { nome: { contains: busca, mode: "insensitive" } },
      { email: { contains: busca, mode: "insensitive" } },
      { telefone: { contains: busca, mode: "insensitive" } },
    ];
  }

  const [accounts, planos, pacotesAtivos] = await Promise.all([
    prisma.account.findMany({
      where,
      include: {
        subscriptions: {
          where: { status: SubscriptionStatus.ATIVA },
          include: { plan: true },
          take: 1,
        },
        unidades: { where: { ativa: true }, select: { id: true } },
        subdominios: {
          orderBy: { createdAt: "asc" },
          select: { slug: true },
          take: 1,
        },
        accountPacotes: {
          include: {
            pacote: {
              select: { id: true, nome: true, tipo: true, preco: true },
            },
          },
          orderBy: { criadoEm: "desc" },
        },
        _count: {
          select: {
            profissionais: true,
            servicos: true,
            clientesBarbearia: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.plan.findMany({ where: { ativo: true }, orderBy: { preco: "asc" } }),
    prisma.pacote.findMany({
      where: { ativo: true },
      orderBy: [{ tipo: "asc" }, { nome: "asc" }],
      select: { id: true, nome: true, tipo: true, preco: true },
    }),
  ]);

  const trintaDiasAtras = diasAtras(30);
  const contasRecentes = await prisma.account.findMany({
    where: { isDemo: false, createdAt: { gte: trintaDiasAtras }, excluida: false, accountType: "NICHO" },
    select: { id: true },
  });

  const [valoresMensais, ativacoes, ativacoesRecentes] = await Promise.all([
    Promise.all(accounts.map((acc) => valorMensalConta(acc.id))),
    obterAtivacaoEmLote(accounts.map((acc) => acc.id)),
    obterAtivacaoEmLote(contasRecentes.map((acc) => acc.id)),
  ]);

  const funil = ETAPAS_ATIVACAO.map((etapa) => ({
    etapa,
    total: [...ativacoesRecentes.values()].filter((a) => a.etapa === etapa).length,
  }));

  const accountsSerializados = accounts.map((acc, index) => ({
    id: acc.id,
    nome: acc.nome,
    email: acc.email,
    nicho: acc.nicho,
    status: acc.status,
    subdominio: acc.subdominios[0]?.slug ?? "—",
    createdAt: acc.createdAt.toISOString(),
    origem: {
      utmSource: acc.origemUtmSource,
      utmMedium: acc.origemUtmMedium,
      utmCampaign: acc.origemUtmCampaign,
      referrer: acc.origemReferrer,
      gclid: acc.gclid,
      ttclid: acc.ttclid,
    },
    unidades: acc.unidades,
    _count: acc._count,
    ativacao: (() => {
      const a = ativacoes.get(acc.id);
      return a
        ? { ...a, ultimoAcessoEm: a.ultimoAcessoEm?.toISOString() ?? null }
        : null;
    })(),
    valorMensal: valoresMensais[index],
    subscriptions: acc.subscriptions.map((sub) => ({
      id: sub.id,
      precoPagoNoMomento: sub.precoPagoNoMomento.toString(),
      proximaCobranca: sub.proximaCobranca?.toISOString() ?? null,
      cortesiaAte: sub.cortesiaAte?.toISOString() ?? null,
      plan: {
        id: sub.plan.id,
        nome: sub.plan.nome,
        preco: sub.plan.preco.toString(),
      },
    })),
    accountPacotes: acc.accountPacotes.map((ap) => ({
      id: ap.id,
      pacoteId: ap.pacoteId,
      origem: ap.origem,
      ativo: ap.ativo,
      suspensoPorPlano: ap.suspensoPorPlano,
      quantidade: ap.quantidade,
      pacote: {
        id: ap.pacote.id,
        nome: ap.pacote.nome,
        tipo: ap.pacote.tipo,
        preco: ap.pacote.preco.toString(),
      },
    })),
  }));

  const planosSerializados = planos.map((p) => ({
    id: p.id,
    nome: p.nome,
    preco: p.preco.toString(),
  }));

  return (
    <AdminPageShell
      title="Contas"
      description="Gerencie contas, planos, status e exclusão."
    >
      <AdminContasNav pathname="/admin/contas" />
      <section className="admin-card admin-card--static mb-6 p-4">
        <h3 className="text-sm font-semibold text-foreground">
          Ativação — contas criadas nos últimos 30 dias ({contasRecentes.length})
        </h3>
        <p className="mt-0.5 text-xs text-muted">Quantas pararam em cada etapa.</p>
        <ol className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
          {funil.map((f, i) => (
            <li key={f.etapa} className="flex items-center gap-2">
              {i > 0 ? <span className="text-muted">→</span> : null}
              <span className="text-muted">{ETAPA_ATIVACAO_LABEL[f.etapa]}</span>
              <span className="font-semibold text-foreground">{f.total}</span>
            </li>
          ))}
        </ol>
      </section>
      <AdminClientesShell
        accounts={accountsSerializados}
        planos={planosSerializados}
        pacotesDisponiveis={pacotesAtivos.map((p) => ({
          id: p.id,
          nome: p.nome,
          tipo: p.tipo,
          preco: p.preco.toString(),
        }))}
        filtroStatus={status}
        filtroBusca={busca}
      />
    </AdminPageShell>
  );
}
