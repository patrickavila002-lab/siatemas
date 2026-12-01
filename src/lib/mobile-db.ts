import { prisma } from "@/lib/prisma";
import { randomUUID } from "crypto";

let ready: Promise<void> | null = null;

export type MobileUserRow = {
  id: string;
  pessoa_global_id: string;
  nome: string;
  email: string | null;
  telefone: string | null;
  password_hash: string | null;
  google_id: string | null;
  foto: string | null;
  cpf: string | null;
  email_verified: boolean;
  verify_code: string | null;
  verify_expires: Date | null;
  onboarding_done: boolean;
  criado_em: Date;
  atualizado_em: Date;
};

export type MobileAddressRow = {
  id: string;
  user_id: string;
  rotulo: string;
  cep: string | null;
  logradouro: string;
  numero: string | null;
  complemento: string | null;
  bairro: string | null;
  cidade: string;
  estado: string;
};

export type MobileReminderRow = {
  id: string;
  user_id: string;
  titulo: string;
  data: string;
  dias_antes: number;
  criado_em: Date;
};

async function createTables() {
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS mobile_users (
      id TEXT PRIMARY KEY,
      pessoa_global_id TEXT UNIQUE NOT NULL,
      nome TEXT NOT NULL,
      email TEXT UNIQUE,
      telefone TEXT UNIQUE,
      password_hash TEXT,
      google_id TEXT UNIQUE,
      foto TEXT,
      cpf TEXT,
      email_verified BOOLEAN NOT NULL DEFAULT FALSE,
      verify_code TEXT,
      verify_expires TIMESTAMPTZ,
      onboarding_done BOOLEAN NOT NULL DEFAULT FALSE,
      criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      atualizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS mobile_favorites (
      user_id TEXT NOT NULL,
      slug TEXT NOT NULL,
      unidade_id TEXT,
      criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      PRIMARY KEY (user_id, slug)
    )
  `);
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS mobile_reminders (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      titulo TEXT NOT NULL,
      data DATE NOT NULL,
      dias_antes INTEGER NOT NULL DEFAULT 1,
      criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS mobile_push_tokens (
      token TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      platform TEXT,
      last_used_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await prisma.$executeRawUnsafe(
    `ALTER TABLE mobile_push_tokens ADD COLUMN IF NOT EXISTS platform TEXT`,
  );
  await prisma.$executeRawUnsafe(
    `ALTER TABLE mobile_push_tokens ADD COLUMN IF NOT EXISTS last_used_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`,
  );
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS mobile_booking_reviews (
      booking_id TEXT PRIMARY KEY,
      avaliacao_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await prisma.$executeRawUnsafe(
    `CREATE INDEX IF NOT EXISTS mobile_booking_reviews_user_idx ON mobile_booking_reviews (user_id)`,
  );
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS mobile_addresses (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      rotulo TEXT NOT NULL DEFAULT 'Casa',
      cep TEXT,
      logradouro TEXT NOT NULL,
      numero TEXT,
      complemento TEXT,
      bairro TEXT,
      cidade TEXT NOT NULL,
      estado TEXT NOT NULL
    )
  `);
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS mobile_notification_prefs (
      user_id TEXT PRIMARY KEY,
      agendamento BOOLEAN NOT NULL DEFAULT TRUE,
      fila BOOLEAN NOT NULL DEFAULT TRUE,
      calendario BOOLEAN NOT NULL DEFAULT TRUE,
      reengajamento BOOLEAN NOT NULL DEFAULT TRUE,
      plano BOOLEAN NOT NULL DEFAULT TRUE
    )
  `);
}

export function ensureMobileTables() {
  if (!ready) {
    ready = createTables().catch((error) => {
      ready = null;
      throw error;
    });
  }
  return ready;
}

export function newId() {
  return randomUUID();
}

export async function findMobileUserById(id: string) {
  await ensureMobileTables();
  const rows = await prisma.$queryRawUnsafe<MobileUserRow[]>(
    `SELECT * FROM mobile_users WHERE id = $1 LIMIT 1`,
    id,
  );
  return rows[0] ?? null;
}

export async function findMobileUserByEmail(email: string) {
  await ensureMobileTables();
  const rows = await prisma.$queryRawUnsafe<MobileUserRow[]>(
    `SELECT * FROM mobile_users WHERE lower(email) = lower($1) LIMIT 1`,
    email,
  );
  return rows[0] ?? null;
}

export async function findMobileUserByTelefone(telefone: string) {
  await ensureMobileTables();
  const rows = await prisma.$queryRawUnsafe<MobileUserRow[]>(
    `SELECT * FROM mobile_users WHERE telefone = $1 LIMIT 1`,
    telefone,
  );
  return rows[0] ?? null;
}

export async function insertMobileUser(row: {
  id: string;
  pessoaGlobalId: string;
  nome: string;
  email: string | null;
  telefone: string | null;
  passwordHash: string | null;
  googleId?: string | null;
  foto?: string | null;
  cpf?: string | null;
  emailVerified?: boolean;
  verifyCode?: string | null;
  verifyExpires?: Date | null;
}) {
  await ensureMobileTables();
  await prisma.$executeRawUnsafe(
    `INSERT INTO mobile_users (
      id, pessoa_global_id, nome, email, telefone, password_hash,
      google_id, foto, cpf, email_verified, verify_code, verify_expires
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
    row.id,
    row.pessoaGlobalId,
    row.nome,
    row.email,
    row.telefone,
    row.passwordHash,
    row.googleId ?? null,
    row.foto ?? null,
    row.cpf ?? null,
    row.emailVerified ?? false,
    row.verifyCode ?? null,
    row.verifyExpires ?? null,
  );
}

export async function updateMobileUser(
  id: string,
  patch: Partial<{
    nome: string;
    email: string | null;
    telefone: string | null;
    passwordHash: string | null;
    googleId: string | null;
    foto: string | null;
    cpf: string | null;
    emailVerified: boolean;
    verifyCode: string | null;
    verifyExpires: Date | null;
    onboardingDone: boolean;
  }>,
) {
  await ensureMobileTables();
  const sets: string[] = ["atualizado_em = NOW()"];
  const values: unknown[] = [];
  const map: Record<string, string> = {
    nome: "nome",
    email: "email",
    telefone: "telefone",
    passwordHash: "password_hash",
    googleId: "google_id",
    foto: "foto",
    cpf: "cpf",
    emailVerified: "email_verified",
    verifyCode: "verify_code",
    verifyExpires: "verify_expires",
    onboardingDone: "onboarding_done",
  };
  for (const [key, column] of Object.entries(map)) {
    if (key in patch) {
      values.push(patch[key as keyof typeof patch] ?? null);
      sets.push(`${column} = $${values.length}`);
    }
  }
  values.push(id);
  await prisma.$executeRawUnsafe(
    `UPDATE mobile_users SET ${sets.join(", ")} WHERE id = $${values.length}`,
    ...values,
  );
}

export async function deleteMobileUser(id: string) {
  await ensureMobileTables();
  await prisma.$executeRawUnsafe(`DELETE FROM mobile_favorites WHERE user_id = $1`, id);
  await prisma.$executeRawUnsafe(`DELETE FROM mobile_reminders WHERE user_id = $1`, id);
  await prisma.$executeRawUnsafe(`DELETE FROM mobile_push_tokens WHERE user_id = $1`, id);
  await prisma.$executeRawUnsafe(`DELETE FROM mobile_booking_reviews WHERE user_id = $1`, id);
  await prisma.$executeRawUnsafe(`DELETE FROM mobile_addresses WHERE user_id = $1`, id);
  await prisma.$executeRawUnsafe(
    `DELETE FROM mobile_notification_prefs WHERE user_id = $1`,
    id,
  );
  await prisma.$executeRawUnsafe(`DELETE FROM mobile_users WHERE id = $1`, id);
}

export function publicMobileUser(user: MobileUserRow) {
  return {
    id: user.id,
    pessoaGlobalId: user.pessoa_global_id,
    nome: user.nome,
    email: user.email,
    telefone: user.telefone,
    foto: user.foto,
    cpf: user.cpf,
    verificado: user.email_verified,
    onboardingConcluido: user.onboarding_done,
  };
}
