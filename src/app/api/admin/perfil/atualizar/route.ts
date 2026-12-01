import { requireSuperAdminAction } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const session = await requireSuperAdminAction();
    const { nome, email } = (await request.json()) as {
      nome?: string;
      email?: string;
    };

    if (!nome?.trim() || !email?.trim()) {
      return NextResponse.json({ error: "Preencha todos os campos." }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { email: session.user.email! },
    });
    if (!user) {
      return NextResponse.json({ error: "Usuário não encontrado." }, { status: 404 });
    }

    const emailNormalizado = email.toLowerCase().trim();
    const existente = await prisma.user.findFirst({
      where: { email: emailNormalizado, NOT: { id: user.id } },
    });
    if (existente) {
      return NextResponse.json({ error: "Este e-mail já está em uso." }, { status: 400 });
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { nome: nome.trim(), email: emailNormalizado },
    });

    return NextResponse.json({ message: "Perfil atualizado com sucesso!" });
  } catch {
    return NextResponse.json({ error: "Acesso negado." }, { status: 403 });
  }
}
