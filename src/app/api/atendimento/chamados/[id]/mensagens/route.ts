import {
  requireSuperAdminOrAtendenteAction,
} from "@/lib/auth-guards"
import { statusAposMensagemAtendente } from "@/lib/chamado-workflow"
import { prisma } from "@/lib/prisma"
import { NextResponse } from "next/server"

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  let session
  try {
    session = await requireSuperAdminOrAtendenteAction()
  } catch {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 })
  }

  const { id } = await params
  const body = (await request.json().catch(() => ({}))) as {
    conteudo?: string
    profissionalId?: string
    geradoPorIA?: boolean
  }
  const conteudo = body.conteudo
  const profissionalId = body.profissionalId
  const geradoPorIA = Boolean(body.geradoPorIA)

  if (!conteudo?.trim()) {
    return NextResponse.json({ error: "Mensagem vazia." }, { status: 400 })
  }

  const chamado = await prisma.chamado.findUnique({
    where: { id },
    include: { account: { select: { email: true, nome: true } } },
  })

  if (!chamado) {
    return NextResponse.json({ error: "Não encontrado" }, { status: 404 })
  }

  const profissional = profissionalId
    ? await prisma.profissionalPlataforma.findUnique({
        where: { id: profissionalId },
        select: { nome: true },
      })
    : null

  const autorNome =
    profissional?.nome ??
    (session.user.role === "SUPER_ADMIN"
      ? session.user.name?.trim() || "Admin Vellum IA"
      : "Suporte Vellum IA")

  const mensagem = await prisma.chamadoMensagem.create({
    data: {
      chamadoId: id,
      autorTipo: "ATENDENTE",
      autorNome,
      conteudo,
      atendenteId: profissionalId ?? null,
      geradoPorIA,
    },
  })

  const novoStatus = statusAposMensagemAtendente(chamado.status)
  if (novoStatus || (profissionalId && !chamado.atendenteId)) {
    await prisma.chamado.update({
      where: { id },
      data: {
        ...(novoStatus ? { status: novoStatus } : {}),
        ...(profissionalId && !chamado.atendenteId
          ? { atendenteId: profissionalId }
          : {}),
      },
    })
  }

  if (chamado.account) {
    try {
      const { enviarEmail } = await import("@/lib/email")
      const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"
      await enviarEmail({
        para: chamado.account.email,
        assunto: `[Vellum IA Suporte] Resposta: ${chamado.titulo}`,
        html: `
          <div style="font-family:sans-serif;max-width:560px;margin:0 auto;padding:24px">
            <p>Olá, <strong>${chamado.account.nome}</strong>!</p>
            <p>Nossa equipe respondeu ao seu chamado <strong>${chamado.titulo}</strong>:</p>
            <div style="background:#f0fdf4;border-left:4px solid #22c55e;padding:16px;border-radius:8px;margin:16px 0">
              <p style="margin:0">${conteudo}</p>
            </div>
            <a href="${baseUrl}/dashboard"
              style="display:inline-block;background:#667491;color:white;padding:12px 24px;border-radius:8px;text-decoration:none">
              Ver no painel →
            </a>
          </div>
        `,
      })
    } catch (e) {
      console.error("[atendimento] Falha ao notificar cliente:", e)
    }
  }

  return NextResponse.json({ mensagem })
}
