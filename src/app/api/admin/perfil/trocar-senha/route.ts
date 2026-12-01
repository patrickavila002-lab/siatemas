import { requireSuperAdminAction } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const session = await requireSuperAdminAction();
    const { senhaAtual, novaSenha } = (await request.json()) as {
      senhaAtual?: string;
      novaSenha?: string;
    };

    if (!senhaAtual || !novaSenha) {
      return NextResponse.json({ error: "Preencha todos os campos." }, { status: 400 });
    }

    if (novaSenha.length < 8) {
      return NextResponse.json({ error: "Mínimo 8 caracteres." }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { email: session.user.email! },
    });
    if (!user) {
      return NextResponse.json({ error: "Usuário não encontrado." }, { status: 404 });
    }

    const valida = await bcrypt.compare(senhaAtual, user.senha);
    if (!valida) {
      return NextResponse.json({ error: "Senha atual incorreta." }, { status: 400 });
    }

    const hash = await bcrypt.hash(novaSenha, 12);
    await prisma.user.update({ where: { id: user.id }, data: { senha: hash } });

    return NextResponse.json({ message: "Senha atualizada com sucesso!" });
  } catch {
    return NextResponse.json({ error: "Acesso negado." }, { status: 403 });
  }
}
