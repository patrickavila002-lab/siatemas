import type { Prisma } from "@/generated/prisma/client";

const ESPECIALIDADE_DONO: Record<string, string> = {
  BARBEARIA: "Barbeiro",
  PETSHOP: "Banho e tosa",
  ESTETICA: "Esteticista",
};

/**
 * Toda unidade nasce com o dono como profissional (o registro rápido do
 * painel funciona no primeiro clique). Serviços e horário de funcionamento
 * não são inventados: o dono configura, e até lá o site mostra "Agendar pelo
 * WhatsApp". Não mexe no que já existe.
 */
export async function seedOperacaoBase(
  tx: Prisma.TransactionClient,
  params: { accountId: string; unidadeId: string; nomeDono: string; nicho: string },
) {
  const { accountId, unidadeId, nomeDono, nicho } = params;
  const profissionais = await tx.profissional.count({ where: { unidadeId } });
  if (profissionais === 0) {
    await tx.profissional.create({
      data: {
        accountId,
        unidadeId,
        nome: nomeDono.trim() || "Eu",
        especialidade: ESPECIALIDADE_DONO[nicho] ?? "Profissional",
      },
    });
  }
}
