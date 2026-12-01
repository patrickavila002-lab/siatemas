import bcrypt from "bcryptjs";
import { createHmac, randomInt, timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";
import { enviarCodigoVerificacaoMeuCorte } from "@/lib/email";
import {
  findMobileUserById,
  type MobileUserRow,
  publicMobileUser,
} from "@/lib/mobile-db";
import { enforceMobileRateLimit } from "@/lib/mobile-rate-limit";
import { normalizarTelefonePessoaGlobal } from "@/lib/resolver-pessoa-global";

/**
 * JWT HS256 no mesmo formato do pacote `jose` (header.payload.signature).
 * Implementado com crypto nativo para não alterar o package.json da Vellum IA.
 */
export type MobileJwtPayload = {
  sub: string;
  pessoaGlobalId: string;
  nome: string;
  email: string | null;
  telefone: string | null;
};

function getSecret() {
  return (
    process.env.MOBILE_JWT_SECRET ||
    process.env.AUTH_SECRET ||
    "meucorte-dev-secret-change-me"
  );
}

function b64url(input: string | Buffer) {
  return Buffer.from(input).toString("base64url");
}

function b64urlJson(value: unknown) {
  return b64url(JSON.stringify(value));
}

export function signMobileToken(payload: MobileJwtPayload, days = 30) {
  const header = b64urlJson({ alg: "HS256", typ: "JWT" });
  const now = Math.floor(Date.now() / 1000);
  const body = b64urlJson({
    ...payload,
    iat: now,
    exp: now + days * 24 * 60 * 60,
  });
  const sig = createHmac("sha256", getSecret())
    .update(`${header}.${body}`)
    .digest("base64url");
  return `${header}.${body}.${sig}`;
}

export function verifyMobileToken(token: string): MobileJwtPayload | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [header, body, signature] = parts;
  const expected = createHmac("sha256", getSecret())
    .update(`${header}.${body}`)
    .digest("base64url");
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    if (typeof payload.exp === "number" && payload.exp < Date.now() / 1000) {
      return null;
    }
    if (typeof payload.sub !== "string") return null;
    return {
      sub: payload.sub,
      pessoaGlobalId: payload.pessoaGlobalId,
      nome: payload.nome,
      email: payload.email ?? null,
      telefone: payload.telefone ?? null,
    };
  } catch {
    return null;
  }
}

export async function hashPassword(plain: string) {
  return bcrypt.hash(plain, 12);
}

export async function verifyPassword(plain: string, hash: string) {
  return bcrypt.compare(plain, hash);
}

export function gerarCodigoVerificacao() {
  return randomInt(100000, 1000000).toString();
}

export async function enviarCodigoVerificacao(
  email: string | null | undefined,
  codigo: string,
) {
  if (!email) return;
  try {
    await enviarCodigoVerificacaoMeuCorte(email, codigo);
  } catch (error) {
    console.error("[mobile] falha ao enviar código de verificação", error);
  }
}

export function codigoExpiraEm(minutes = 10) {
  return new Date(Date.now() + minutes * 60 * 1000);
}

export const MOBILE_SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Cache-Control": "no-store",
};

export function jsonError(error: string, status = 400) {
  return NextResponse.json({ error }, { status, headers: MOBILE_SECURITY_HEADERS });
}

export function jsonOk(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: MOBILE_SECURITY_HEADERS });
}

export function bearerToken(request: Request) {
  const header = request.headers.get("authorization") ?? "";
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match?.[1]?.trim() || null;
}

export async function requireMobileUser(
  request: Request,
  opts?: { maxAttempts?: number; bucket?: string },
): Promise<
  | { user: MobileUserRow; token: string }
  | { response: NextResponse }
> {
  const limited = enforceMobileRateLimit(request, {
    maxAttempts: opts?.maxAttempts ?? 60,
    windowMs: 60_000,
    bucket: opts?.bucket ?? new URL(request.url).pathname,
  });
  if (limited) return { response: limited };

  const token = bearerToken(request);
  if (!token) {
    return { response: jsonError("Faça login para continuar.", 401) };
  }
  const payload = verifyMobileToken(token);
  if (!payload) {
    return { response: jsonError("Sessão expirada. Entre novamente.", 401) };
  }
  const user = await findMobileUserById(payload.sub);
  if (!user) {
    return { response: jsonError("Conta não encontrada.", 401) };
  }
  return { user, token };
}

export function authResponse(user: MobileUserRow, extra?: Record<string, unknown>) {
  const token = signMobileToken({
    sub: user.id,
    pessoaGlobalId: user.pessoa_global_id,
    nome: user.nome,
    email: user.email,
    telefone: user.telefone,
  });
  return jsonOk({
    token,
    user: publicMobileUser(user),
    ...extra,
  });
}

export function parseIdentifier(value: string) {
  const trimmed = value.trim();
  if (trimmed.includes("@")) {
    return { email: trimmed.toLowerCase(), telefone: null };
  }
  const telefone = normalizarTelefonePessoaGlobal(trimmed);
  return { email: null, telefone };
}

export function digitsOnly(value: string) {
  return value.replace(/\D/g, "");
}
