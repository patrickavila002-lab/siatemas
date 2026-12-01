import { requireTenantUserApi } from "@/lib/auth-guards";
import {
  encerrarSessao,
  getEstado,
  getNumeroSessao,
  getQR,
  iniciarSessao,
  sincronizarEstadoAposRestart,
} from "@/lib/baileys-sessions";
import { prisma } from "@/lib/prisma";
import { getUnidadeIdForCreate } from "@/lib/unidade-scope";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

async function resolveTenant(request: Request) {
  const { searchParams } = new URL(request.url);
  const tenant = searchParams.get("tenant")?.trim();

  if (!tenant) {
    return null;
  }

  return requireTenantUserApi(tenant);
}

export async function GET(request: Request) {
  const auth = await resolveTenant(request);

  if (!auth) {
    return NextResponse.json({ error: "Acesso negado." }, { status: 401 });
  }

  const { account } = auth;
  const unidadeId = await getUnidadeIdForCreate(account.id);

  if (!unidadeId) {
    return NextResponse.json(
      { error: "Nenhuma unidade selecionada." },
      { status: 400 },
    );
  }

  await sincronizarEstadoAposRestart(unidadeId);

  const memoriaEstado = getEstado(unidadeId);
  const config = await prisma.tenantSiteConfig.findUnique({
    where: { unidadeId },
    select: {
      whatsappNumero: true,
      whatsappConectadoEm: true,
    },
  });

  const estado = memoriaEstado;
  const numero =
    memoriaEstado === "CONECTADO"
      ? (getNumeroSessao(unidadeId) ?? config?.whatsappNumero ?? null)
      : null;

  return NextResponse.json({
    estado,
    qrCode: estado === "AGUARDANDO_QR" ? getQR(unidadeId) : null,
    numero,
    conectadoEm:
      estado === "CONECTADO" && config?.whatsappConectadoEm
        ? config.whatsappConectadoEm.toISOString()
        : null,
  });
}

export async function POST(request: Request) {
  const auth = await resolveTenant(request);

  if (!auth) {
    return NextResponse.json({ error: "Acesso negado." }, { status: 401 });
  }

  const { account } = auth;
  const unidadeId = await getUnidadeIdForCreate(account.id);

  if (!unidadeId) {
    return NextResponse.json(
      { error: "Nenhuma unidade selecionada." },
      { status: 400 },
    );
  }

  let body: { acao?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Corpo inválido." }, { status: 400 });
  }

  const acao = body.acao;

  if (acao === "conectar") {
    try {
      await iniciarSessao(unidadeId);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Não foi possível iniciar a conexão.";
      return NextResponse.json({ error: message }, { status: 500 });
    }

    return NextResponse.json({
      estado: getEstado(unidadeId),
      qrCode: getQR(unidadeId),
      numero: getNumeroSessao(unidadeId),
    });
  }

  if (acao === "desconectar") {
    await encerrarSessao(unidadeId);
    return NextResponse.json({
      estado: "DESCONECTADO",
      qrCode: null,
      numero: null,
      conectadoEm: null,
    });
  }

  return NextResponse.json({ error: "Ação inválida." }, { status: 400 });
}
