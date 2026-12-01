import { auth } from "@/lib/auth"
import { notificarAdmin } from "@/lib/admin-notificacoes"
import { prisma } from "@/lib/prisma"
import { NextResponse } from "next/server"

export async function GET() {
  const session = await auth()
  if (!session?.user?.accountId) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 })
  }

  const chamados = await prisma.chamado.findMany({
    where: { accountId: session.user.accountId },
    include: {
      atendente: { select: { nome: true, avatar: true, cargo: true } },
      mensagens: {
        orderBy: { criadoEm: "desc" },
        take: 1,
        select: { conteudo: true, criadoEm: true, autorTipo: true },
      },
      _count: { select: { mensagens: true } },
    },
    orderBy: { criadoEm: "desc" },
  })

  return NextResponse.json({ chamados })
}

export async function POST(request: Request) {
  const session = await auth()
  if (!session?.user?.accountId) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 })
  }

  const body = (await request.json().catch(() => ({}))) as {
    titulo?: string
    descricao?: string
    contexto?: {
      versaoPainel?: string
      browser?: string
      urlOrigem?: string
    }
  }
  const titulo = body.titulo
  const descricao = body.descricao

  if (!titulo?.trim() || !descricao?.trim()) {
    return NextResponse.json(
      { error: "Título e descrição são obrigatórios." },
      { status: 400 },
    )
  }

  const account = await prisma.account.findUnique({
    where: { id: session.user.accountId },
    select: { nome: true, email: true },
  })

  if (!account) {
    return NextResponse.json({ error: "Conta não encontrada." }, { status: 404 })
  }

  // Cliente nunca define urgência/área — sempre NORMAL + SUPORTE.
  const chamado = await prisma.chamado.create({
    data: {
      accountId: session.user.accountId,
      titulo: titulo.trim(),
      descricao: descricao.trim(),
      prioridade: "NORMAL",
      abertoPor: account.nome,
      emailCliente: account.email,
      status: "ABERTO",
      areaDestino: "SUPORTE",
      contexto: body.contexto
        ? {
            versaoPainel: body.contexto.versaoPainel ?? null,
            browser: body.contexto.browser ?? null,
            urlOrigem: body.contexto.urlOrigem ?? null,
            capturadoEm: new Date().toISOString(),
          }
        : undefined,
    },
  })

  await notificarAdmin({
    tipo: "CHAMADO",
    titulo: `Novo chamado: ${chamado.titulo}`,
    descricao: account.nome,
    url: `/admin/chamados/${chamado.id}`,
    chave: `chamado:${chamado.id}`,
  })

  await prisma.chamadoMensagem.create({
    data: {
      chamadoId: chamado.id,
      autorTipo: "SISTEMA",
      autorNome: "Sistema",
      conteudo: `Chamado aberto por ${account.nome}.\n\n${descricao}`,
    },
  })

  try {
    const { notificarAreaChamado } = await import("@/lib/notificacoes-chamado")
    await notificarAreaChamado({
      areaDestino: "SUPORTE",
      chamadoId: chamado.id,
      titulo,
      origem: account.nome,
    })
  } catch (e) {
    console.error("[chamados] notificação falhou", e)
  }

  const atendentes = await prisma.profissionalPlataforma.findMany({
    where: { cargo: "SUPORTE", ativo: true },
    select: { email: true, nome: true },
  })

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"

  for (const atendente of atendentes) {
    try {
      const { enviarEmail } = await import("@/lib/email")
      await enviarEmail({
        para: atendente.email,
        assunto: `[Vellum IA Suporte] Novo chamado: ${titulo}`,
        html: `
          <div style="font-family:sans-serif;max-width:560px;margin:0 auto">
            <div style="background:#667491;padding:24px;border-radius:12px 12px 0 0">
              <h1 style="color:white;margin:0;font-size:20px">Novo chamado de suporte</h1>
            </div>
            <div style="padding:24px;border:1px solid #e5e7eb;border-top:0;border-radius:0 0 12px 12px">
              <p><strong>Cliente:</strong> ${account.nome}</p>
              <p><strong>Email:</strong> ${account.email}</p>
              <p><strong>Título:</strong> ${titulo}</p>
              <p><strong>Descrição:</strong></p>
              <p style="background:#f9fafb;padding:12px;border-radius:8px">${descricao}</p>
              <a href="${baseUrl}/atendimento/chamados/${chamado.id}"
                style="display:inline-block;background:#667491;color:white;padding:12px 24px;border-radius:8px;text-decoration:none;margin-top:16px">
                Ver chamado →
              </a>
            </div>
          </div>
        `,
      })
    } catch (e) {
      console.error("[chamados] Falha ao notificar atendente:", e)
    }
  }

  return NextResponse.json({ chamado })
}
