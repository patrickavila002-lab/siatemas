import { resumoVagasFundador, type ResumoVagasFundador } from "@/lib/plano-fundador";
import { prisma } from "@/lib/prisma";

export type FunilQuiz = {
  total: number;
  landing: number;
  artigos: number;
  convertidos: number;
  /** % de quizzes que viraram conta (0–100). */
  taxaConversao: number;
  fundador: ResumoVagasFundador;
  /** Contas criadas pelo campo do nome na home (origem "home"). */
  cadastrosHome: number;
  /** Contas criadas pela página /sistema-para-pet-shop. */
  cadastrosPetshop: number;
  /** Contas criadas pela página /sistema-para-estetica. */
  cadastrosEstetica: number;
};

/** Números do diagnóstico pro dashboard do admin (desde sempre). */
export async function carregarFunilQuiz(): Promise<FunilQuiz> {
  const [
    total,
    landing,
    artigos,
    convertidos,
    fundador,
    cadastrosHome,
    cadastrosPetshop,
    cadastrosEstetica,
  ] = await Promise.all([
    prisma.quizResponse.count(),
    prisma.quizResponse.count({ where: { origem: "landing-barbearia" } }),
    prisma.quizResponse.count({ where: { origem: { startsWith: "artigo-" } } }),
    prisma.quizResponse.count({ where: { converteu: true } }),
    resumoVagasFundador(),
    prisma.account.count({ where: { isDemo: false, origemCadastro: "home" } }),
    prisma.account.count({ where: { isDemo: false, origemCadastro: "landing-petshop" } }),
    prisma.account.count({ where: { isDemo: false, origemCadastro: "landing-estetica" } }),
  ]);
  return {
    total,
    landing,
    artigos,
    convertidos,
    taxaConversao: total > 0 ? (convertidos / total) * 100 : 0,
    fundador,
    cadastrosHome,
    cadastrosPetshop,
    cadastrosEstetica,
  };
}

/** Quizzes respondidos por artigo (origem = "artigo-{slug}"). */
export async function quizzesPorArtigo(): Promise<Map<string, number>> {
  const grupos = await prisma.quizResponse.groupBy({
    by: ["origem"],
    where: { origem: { startsWith: "artigo-" } },
    _count: { _all: true },
  });
  return new Map(
    grupos.map((g) => [g.origem.slice("artigo-".length), g._count._all]),
  );
}
