import { prisma } from "@/lib/prisma";
import type { MobileUserRow } from "@/lib/mobile-db";

/** E-mail só serve como identidade depois de confirmado pelo código. */
function emailConfiavel(user: MobileUserRow) {
  return user.email_verified && user.email ? user.email : null;
}

export async function ensureClienteForTenant(params: {
  accountId: string;
  unidadeId: string | null;
  user: MobileUserRow;
}) {
  const { user } = params;
  const digits = (user.telefone ?? "").replace(/\D/g, "");
  const email = emailConfiavel(user);

  // 1. Já vinculado a esta pessoa — o caminho normal depois do primeiro uso.
  const vinculado = await prisma.cliente.findFirst({
    where: { accountId: params.accountId, pessoaGlobalId: user.pessoa_global_id },
    orderBy: { id: "asc" },
  });
  if (vinculado) return vinculado;

  // 2. Cadastro feito pela barbearia (ou pela loja online) com o mesmo e-mail/telefone.
  const existing =
    (email
      ? await prisma.cliente.findFirst({
          where: {
            accountId: params.accountId,
            email: { equals: email, mode: "insensitive" },
          },
          orderBy: { id: "asc" },
        })
      : null) ??
    (digits.length >= 8
      ? await prisma.cliente.findFirst({
          where: {
            accountId: params.accountId,
            telefone: { contains: digits.slice(-9) },
          },
          orderBy: { id: "asc" },
        })
      : null);

  if (existing) {
    // Sem e-mail, o cadastro não seria encontrado por clienteIdsDoUsuario depois.
    if (!existing.pessoaGlobalId || (!existing.email && user.email)) {
      return prisma.cliente.update({
        where: { id: existing.id },
        data: {
          pessoaGlobalId: existing.pessoaGlobalId ?? user.pessoa_global_id,
          email: existing.email ?? user.email,
        },
      });
    }
    return existing;
  }

  return prisma.cliente.create({
    data: {
      accountId: params.accountId,
      unidadeId: params.unidadeId,
      nome: user.nome,
      telefone: user.telefone || "nao-informado",
      email: user.email,
      cpf: user.cpf,
      pessoaGlobalId: user.pessoa_global_id,
      criadoPor: "APP",
    },
  });
}

/**
 * Todos os cadastros de cliente do usuário do app, em qualquer barbearia: os
 * vinculados à pessoa dele e os que a barbearia criou com o e-mail confirmado
 * dele. Cadastros ainda sem pessoa são vinculados na hora.
 */
export async function clienteIdsDoUsuario(user: MobileUserRow) {
  const email = emailConfiavel(user);
  const clientes = await prisma.cliente.findMany({
    where: {
      OR: [
        { pessoaGlobalId: user.pessoa_global_id },
        ...(email ? [{ email: { equals: email, mode: "insensitive" as const } }] : []),
      ],
    },
    select: { id: true, pessoaGlobalId: true },
  });

  const orfaos = clientes.filter((c) => !c.pessoaGlobalId).map((c) => c.id);
  if (orfaos.length > 0) {
    await prisma.cliente.updateMany({
      where: { id: { in: orfaos }, pessoaGlobalId: null },
      data: { pessoaGlobalId: user.pessoa_global_id },
    });
  }

  return clientes.map((c) => c.id);
}
