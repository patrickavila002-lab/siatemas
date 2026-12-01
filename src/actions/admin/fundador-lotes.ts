"use server";

import { PlanType } from "@/generated/prisma/client";
import { requireSuperAdminAction } from "@/lib/auth-guards";
import { PLATFORM_CONFIG_ID } from "@/lib/platform-config";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { z } from "zod";

type Resultado = { success: boolean; message: string };

const loteSchema = z.object({
  preco: z.coerce.number().positive("Informe o preço.").max(100000),
  maxVagas: z.coerce
    .number()
    .int("Vagas precisa ser um número inteiro.")
    .min(1, "Pelo menos 1 vaga por nicho.")
    .max(100000),
});

function revalidar() {
  revalidatePath("/admin");
  revalidatePath("/");
}

/**
 * Lote novo: número seguinte, com os recursos do plano mais alto da vitrine
 * (como o Fundador original). Entra em vigor sozinho quando os anteriores
 * esgotarem em cada nicho.
 */
export async function criarLoteFundador(entrada: unknown): Promise<Resultado> {
  await requireSuperAdminAction();
  const parsed = loteSchema.safeParse(entrada);
  if (!parsed.success) {
    return { success: false, message: parsed.error.issues[0]?.message ?? "Confira os campos." };
  }
  const { preco, maxVagas } = parsed.data;

  const [ultimo, base] = await Promise.all([
    prisma.plan.findFirst({
      where: { tipo: PlanType.FUNDADOR },
      orderBy: [{ lote: "desc" }],
      select: { lote: true },
    }),
    prisma.plan.findFirst({
      where: { ativo: true, oculto: false, tipo: PlanType.NORMAL, preco: { gt: 0 } },
      orderBy: { preco: "desc" },
    }),
  ]);
  const lote = (ultimo?.lote ?? 0) + 1;

  await prisma.plan.create({
    data: {
      nome: `Fundador Lote ${lote}`,
      preco,
      descricao: `Plano Fundador, lote ${lote}: preço pra sempre.`,
      nicho: null,
      maxUnidades: base?.maxUnidades ?? 1,
      temDominioCustom: base?.temDominioCustom ?? false,
      temCrmWhatsapp: base?.temCrmWhatsapp ?? false,
      features: base?.features ?? "",
      paletasLiberadas: base?.paletasLiberadas ?? [],
      temasLiberados: base?.temasLiberados ?? [],
      ativo: true,
      oculto: true,
      tipo: PlanType.FUNDADOR,
      lote,
      maxVagas,
    },
  });
  revalidar();
  return { success: true, message: `Lote ${lote} criado.` };
}

/** Encerra (ou reabre) o Fundador em todos os nichos. Quem já ganhou mantém. */
export async function alternarFundadorEncerrado(encerrar: boolean): Promise<Resultado> {
  await requireSuperAdminAction();
  await prisma.platformConfig.upsert({
    where: { id: PLATFORM_CONFIG_ID },
    update: { fundadorEncerrado: encerrar },
    create: { id: PLATFORM_CONFIG_ID, fundadorEncerrado: encerrar },
  });
  revalidar();
  return {
    success: true,
    message: encerrar ? "Fundador encerrado." : "Fundador reaberto.",
  };
}
