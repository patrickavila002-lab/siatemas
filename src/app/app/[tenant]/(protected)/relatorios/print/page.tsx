import { requireTenantUser } from "@/lib/auth-guards";
import { getNomeServicos } from "@/lib/agendamento-servicos";
import { prisma } from "@/lib/prisma";
import { buildClientesAnalise } from "@/lib/relatorios/barbearia-clientes-analise";
import {
  buildProdutosPlanosAnalise,
  buildReceitaServicos,
} from "@/lib/relatorios/barbearia-produtos-planos-analise";
import { getTenantSiteConfig } from "@/lib/tenant-site-config";
import { resolveTenantHref } from "@/lib/tenant-href";
import { getTenantBasePath } from "@/lib/tenant-paths";
import {
  buildScopeWhere,
  buildScopeWhereWithLegacy,
  resolveQueryScope,
} from "@/lib/unidade-scope";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import {
  RelatoriosBarbeariaPrintClient,
  type RelatoriosBarbeariaData,
} from "./relatorios-barbearia-print-client";

type PrintPageProps = {
  params: Promise<{ tenant: string }>;
  searchParams: Promise<{
    de?: string;
    ate?: string;
    profissionalId?: string;
  }>;
};

export default async function RelatoriosPrintPage({
  params,
  searchParams,
}: PrintPageProps) {
  const { tenant } = await params;
  const { de, ate, profissionalId } = await searchParams;
  const { account, session } = await requireTenantUser(tenant);

  const { scopeId, scopeType, unidadeId } = await resolveQueryScope(account.id);
  const scopeWhere = buildScopeWhere(scopeId, scopeType);
  const legacyScopeWhere = buildScopeWhereWithLegacy(account.id, scopeId, scopeType);

  const unidadeAtiva = unidadeId
    ? await prisma.unidade.findFirst({
        where: { id: unidadeId, accountId: account.id, ativa: true },
        select: { nome: true, nicho: true },
      })
    : null;
  const displayNome = unidadeAtiva?.nome ?? account.nome;

  const inicio = de
    ? new Date(de)
    : new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  const fim = ate ? new Date(`${ate}T23:59:59`) : new Date();

  const duracaoMs = fim.getTime() - inicio.getTime();
  const fimAnterior = new Date(inicio.getTime() - 1);
  const inicioAnterior = new Date(inicio.getTime() - duracaoMs - 1);

  const [agendamentos, siteConfig, clientesAnalise, avaliacoes, agendamentosAnteriores, receitaServicos, analiseProdutosPlanos] =
    await Promise.all([
    prisma.agendamento.findMany({
      where: {
        ...legacyScopeWhere,
        dataHoraInicio: { gte: inicio, lte: fim },
        ...(profissionalId ? { profissionalId } : {}),
      },
      include: {
        cliente: { select: { nome: true } },
        profissional: { select: { nome: true } },
        servico: { select: { nome: true } },
        movimentosFinanceiros: { select: { tipo: true } },
      },
      orderBy: { dataHoraInicio: "asc" },
    }),
    getTenantSiteConfig(account.id),
    buildClientesAnalise({
      scopeWhere: legacyScopeWhere,
      inicio,
      fim,
      profissionalId,
    }),
    prisma.avaliacao.findMany({
      where: { ...legacyScopeWhere, criadaEm: { gte: inicio, lte: fim } },
      select: { nota: true, clienteId: true },
    }),
    prisma.agendamento.findMany({
      where: {
        ...legacyScopeWhere,
        dataHoraInicio: { gte: inicioAnterior, lte: fimAnterior },
        status: "COMPARECEU",
        ...(profissionalId ? { profissionalId } : {}),
      },
      select: { precoCobrado: true },
    }),
    buildReceitaServicos(scopeWhere, inicio, fim),
    buildProdutosPlanosAnalise({ scopeWhere, inicio, fim }),
  ]);

  if (agendamentos.length === 0) {
    const headersList = await headers();
    const basePath = getTenantBasePath(
      tenant,
      headersList,
      headersList.get("host"),
    );
    redirect(resolveTenantHref(basePath, "/relatorios"));
  }

  const receitaAnterior = agendamentosAnteriores.reduce(
    (s, a) => s + Number(a.precoCobrado),
    0,
  );
  const notaMedia =
    avaliacoes.length > 0
      ? avaliacoes.reduce((s, a) => s + a.nota, 0) / avaliacoes.length
      : null;

  const profPorCliente = new Map<string, string>();
  for (const a of agendamentos) {
    if (a.status === "COMPARECEU") {
      profPorCliente.set(a.clienteId, a.profissional.nome);
    }
  }

  const avaliacoesDetalhe = avaliacoes
    .map((av) => ({
      nota: av.nota,
      profissionalNome: av.clienteId ? profPorCliente.get(av.clienteId) ?? null : null,
    }))
    .filter((av): av is { nota: number; profissionalNome: string } => !!av.profissionalNome);

  const data: RelatoriosBarbeariaData = {
    negocio: displayNome,
    nicho: unidadeAtiva?.nicho ?? account.nicho,
    logoUrl: siteConfig.logo,
    geradoPor: session.user.name ?? "Usuário",
    periodo: {
      de: de ?? inicio.toISOString().split("T")[0],
      ate: ate ?? fim.toISOString().split("T")[0],
    },
    agendamentos: agendamentos.map((a) => ({
      id: a.id,
      data: a.dataHoraInicio.toISOString(),
      clienteNome: a.cliente.nome,
      profissionalNome: a.profissional.nome,
      servicoNome: getNomeServicos(a),
      status: a.status,
      valorCobrado: Number(a.precoCobrado),
      pagamentoStatus:
        a.status === "COMPARECEU"
          ? a.movimentosFinanceiros.some((m) => m.tipo === "RECEITA")
            ? "PAGO"
            : "PENDENTE"
          : null,
    })),
    clientesAnalise,
    avaliacoesResumo: {
      total: avaliacoes.length,
      notaMedia,
    },
    avaliacoesDetalhe,
    periodoAnterior: {
      agendamentos: agendamentosAnteriores.length,
      receita: receitaAnterior,
    },
    receitaServicos,
    produtosAnalise: analiseProdutosPlanos.produtosAnalise,
    planosAnalise: analiseProdutosPlanos.planosAnalise,
  };

  return <RelatoriosBarbeariaPrintClient data={data} />;
}
