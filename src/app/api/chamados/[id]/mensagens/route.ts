import { auth } from "@/lib/auth"
import { statusAposMensagemCliente } from "@/lib/chamado-workflow"
import { prisma } from "@/lib/prisma"
import { NextResponse } from "next/server"

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth()
  if (!session?.user?.accountId) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 })
  }

  const { id } = await params

  const chamado = await prisma.chamado.findFirst({
    where: { id, accountId: session.user.accountId },
    include: {
      atendente: { select: { nome: true, avatar: true, cargo: true } },
    },
  })

  if (!chamado) {
    return NextResponse.json({ error: "Chamado não encontrado." }, { status: 404 })
  }

  const mensagens = await prisma.chamadoMensagem.findMany({
    where: { chamadoId: id },
    orderBy: { criadoEm: "asc" },
    include: {
      atendente: { select: { nome: true, avatar: true } },
    },
  })

  return NextResponse.json({ chamado, mensagens })
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth()
  if (!session?.user?.accountId) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 })
  }

  const { id } = await params
  const { conteudo, anexos } = await request.json()

  if (!conteudo?.trim()) {
    return NextResponse.json({ error: "Mensagem vazia." }, { status: 400 })
  }

  const chamado = await prisma.chamado.findFirst({
    where: { id, accountId: session.user.accountId },
    include: { atendente: { select: { email: true, nome: true } } },
  })

  if (!chamado) {
    return NextResponse.json({ error: "Chamado não encontrado." }, { status: 404 })
  }

  if (chamado.status === "FECHADO") {
    return NextResponse.json(
      { error: "Este chamado está fechado." },
      { status: 400 },
    )
  }

  const account = await prisma.account.findUnique({
    where: { id: session.user.accountId },
    select: { nome: true },
  })

  const mensagem = await prisma.chamadoMensagem.create({
    data: {
      chamadoId: id,
      autorTipo: "CLIENTE",
      autorNome: account?.nome ?? "Cliente",
      conteudo,
      anexos: anexos ?? [],
    },
  })

  const novoStatus = statusAposMensagemCliente(chamado.status)
  if (novoStatus) {
    await prisma.chamado.update({
      where: { id },
      data: {
        status: novoStatus,
        resolvidoEm: null,
        fechadoEm: null,
      },
    })
  }

  if (chamado.atendenteId) {
    try {
      const { notificarRespostaChamado } = await import(
        "@/lib/notificacoes-chamado"
      )
      await notificarRespostaChamado({
        atendenteId: chamado.atendenteId,
        titulo: chamado.titulo,
        autorNome: account?.nome ?? "Cliente",
      })
    } catch (e) {
      console.error("[chamados] notificação resposta falhou", e)
    }
  }

  if (chamado.atendente?.email) {
    try {
      const { enviarEmail } = await import("@/lib/email")
      const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"
      await enviarEmail({
        para: chamado.atendente.email,
        assunto: `[Vellum IA Suporte] Nova resposta: ${chamado.titulo}`,
        html: `
          <div style="font-family:sans-serif;max-width:560px;margin:0 auto;padding:24px">
            <p><strong>${account?.nome}</strong> respondeu no chamado <strong>${chamado.titulo}</strong>:</p>
            <p style="background:#f9fafb;padding:12px;border-radius:8px">${conteudo}</p>
            <a href="${baseUrl}/atendimento/chamados/${id}"
              style="display:inline-block;background:#667491;color:white;padding:12px 24px;border-radius:8px;text-decoration:none">
              Ver conversa →
            </a>
          </div>
        `,
      })
    } catch (e) {
      console.error("[chamados] Falha ao notificar atendente:", e)
    }
  }

  return NextResponse.json({ mensagem })
}
