/**
 * Sessões Baileys em memória por unidade (unidadeId).
 *
 * IMPORTANTE: ao reiniciar o servidor, o Map é limpo e as conexões precisam
 * ser restabelecidas (novo QR ou reconexão via credenciais em disco em
 * {tmpdir}/baileys-sessions/{unidadeId}/). Isso é esperado nesta fase.
 */
import { prisma } from "@/lib/prisma";
import { normalizeBrazilWhatsappNumber } from "@/lib/whatsapp";
import makeWASocket, {
  DisconnectReason,
  fetchLatestBaileysVersion,
  useMultiFileAuthState,
  type WASocket,
} from "@whiskeysockets/baileys";
import type { Boom } from "@hapi/boom";
import fs from "fs/promises";
import os from "os";
import path from "path";
import pino from "pino";
import QRCode from "qrcode";

export type BaileysEstado = "DESCONECTADO" | "AGUARDANDO_QR" | "CONECTADO";

type BaileysSession = {
  unidadeId: string;
  socket: WASocket | null;
  estado: BaileysEstado;
  qrCode: string | null;
  numero: string | null;
  iniciando: boolean;
};

const sessions = new Map<string, BaileysSession>();

function getAuthDir(unidadeId: string) {
  return path.join(os.tmpdir(), "baileys-sessions", unidadeId);
}

export function getEstado(unidadeId: string): BaileysEstado {
  return sessions.get(unidadeId)?.estado ?? "DESCONECTADO";
}

export function getQR(unidadeId: string): string | null {
  return sessions.get(unidadeId)?.qrCode ?? null;
}

export function getNumeroSessao(unidadeId: string): string | null {
  return sessions.get(unidadeId)?.numero ?? null;
}

async function salvarConexaoNoBanco(unidadeId: string, numero: string) {
  const unidade = await prisma.unidade.findUnique({
    where: { id: unidadeId },
    select: { accountId: true },
  });
  if (!unidade) return;

  const data = {
    whatsappConectado: true,
    whatsappNumero: numero,
    whatsappConectadoEm: new Date(),
  };

  await prisma.tenantSiteConfig.upsert({
    where: { unidadeId },
    update: data,
    create: {
      unidadeId,
      accountId: unidade.accountId,
      ...data,
    },
  });
}

export async function limparConexaoNoBanco(unidadeId: string) {
  await prisma.tenantSiteConfig.updateMany({
    where: { unidadeId },
    data: {
      whatsappConectado: false,
      whatsappNumero: null,
      whatsappConectadoEm: null,
    },
  });
}

export async function iniciarSessao(unidadeId: string): Promise<void> {
  const existing = sessions.get(unidadeId);
  if (
    existing &&
    (existing.estado === "CONECTADO" ||
      existing.estado === "AGUARDANDO_QR" ||
      existing.iniciando)
  ) {
    return;
  }

  const session: BaileysSession = {
    unidadeId,
    socket: null,
    estado: "AGUARDANDO_QR",
    qrCode: null,
    numero: null,
    iniciando: true,
  };
  sessions.set(unidadeId, session);

  try {
    const authDir = getAuthDir(unidadeId);
    await fs.mkdir(authDir, { recursive: true });

    const { state, saveCreds } = await useMultiFileAuthState(authDir);
    const { version } = await fetchLatestBaileysVersion();

    const socket = makeWASocket({
      version,
      auth: state,
      logger: pino({ level: "silent" }),
      printQRInTerminal: false,
      browser: ["Vellum IA", "Chrome", "1.0.0"],
    });

    session.socket = socket;
    session.iniciando = false;

    socket.ev.on("creds.update", saveCreds);

    socket.ev.on("connection.update", async (update) => {
      const { connection, lastDisconnect, qr } = update;

      if (qr) {
        session.estado = "AGUARDANDO_QR";
        try {
          session.qrCode = await QRCode.toDataURL(qr);
        } catch {
          session.qrCode = null;
        }
      }

      if (connection === "open") {
        session.estado = "CONECTADO";
        session.qrCode = null;
        const jid = socket.user?.id ?? "";
        const numero = jid.split(":")[0]?.split("@")[0] ?? null;
        session.numero = numero;
        if (numero) {
          await salvarConexaoNoBanco(unidadeId, numero).catch(() => {});
        }
      }

      if (connection === "close") {
        const statusCode = (lastDisconnect?.error as Boom | undefined)?.output
          ?.statusCode;

        if (statusCode === DisconnectReason.loggedOut) {
          session.estado = "DESCONECTADO";
          session.qrCode = null;
          session.numero = null;
          sessions.delete(unidadeId);
          await limparConexaoNoBanco(unidadeId).catch(() => {});
          return;
        }

        if (statusCode === DisconnectReason.restartRequired) {
          sessions.delete(unidadeId);
          await iniciarSessao(unidadeId).catch(() => {});
          return;
        }

        session.estado = "DESCONECTADO";
        session.qrCode = null;
      }
    });
  } catch {
    sessions.delete(unidadeId);
    throw new Error("Não foi possível iniciar a sessão do WhatsApp.");
  }
}

export async function encerrarSessao(unidadeId: string): Promise<void> {
  const session = sessions.get(unidadeId);

  if (session?.socket) {
    try {
      await session.socket.logout();
    } catch {
      try {
        session.socket.end(undefined);
      } catch {
        // ignora falha ao encerrar socket
      }
    }
  }

  sessions.delete(unidadeId);

  const authDir = getAuthDir(unidadeId);
  await fs.rm(authDir, { recursive: true, force: true }).catch(() => {});
  await limparConexaoNoBanco(unidadeId).catch(() => {});
}

export async function enviarMensagemViaBaileys(
  unidadeId: string,
  telefone: string,
  mensagem: string,
): Promise<boolean> {
  console.log("[WA-DEBUG] unidadeId:", unidadeId);
  console.log("[WA-DEBUG] sessão existe:", sessions.has(unidadeId));
  console.log("[WA-DEBUG] estado da sessão:", sessions.get(unidadeId)?.estado);
  console.log("[WA-DEBUG] socket existe:", !!sessions.get(unidadeId)?.socket);
  console.log("[WA-DEBUG] telefone recebido:", telefone);

  const session = sessions.get(unidadeId);
  if (!session || session.estado !== "CONECTADO" || !session.socket) {
    console.log("[WhatsApp] enviarMensagemViaBaileys: sessão indisponível", {
      unidadeId,
      estado: session?.estado ?? "DESCONECTADO",
      temSocket: Boolean(session?.socket),
    });
    return false;
  }

  const socket = session.socket;

  try {
    let jid: string;

    if (!telefone.trim()) {
      const userJid = socket.user?.id;
      if (!userJid) {
        console.log("[WA-DEBUG] telefone vazio e socket.user.id indisponível");
        return false;
      }
      jid = userJid.includes("@") ? userJid : `${userJid}@s.whatsapp.net`;
    } else {
      try {
        const numero = normalizeBrazilWhatsappNumber(telefone);
        jid = `${numero}@s.whatsapp.net`;
      } catch {
        console.log("[WhatsApp] enviarMensagemViaBaileys: telefone inválido", telefone);
        return false;
      }
    }

    console.log("[WA-DEBUG] JID gerado:", jid);
    console.log("[WA-DEBUG] socket.user:", socket.user);
    console.log("[WA-DEBUG] socket.user.id:", socket.user?.id);
    console.log(
      "[WA-DEBUG] socket.authState:",
      socket.authState?.creds?.registered,
    );

    try {
      console.log("[WA-DEBUG] Chamando sendMessage...");
      const result = await socket.sendMessage(jid, { text: mensagem });
      console.log("[WA-DEBUG] sendMessage resultado:", JSON.stringify(result));
      return true;
    } catch (err) {
      console.error("[WA-DEBUG] sendMessage ERRO:", err);
      throw err;
    }
  } catch (error) {
    console.log("[WhatsApp] sendMessage erro:", error);
    return false;
  }
}

async function authDirHasCreds(unidadeId: string): Promise<boolean> {
  try {
    await fs.access(path.join(getAuthDir(unidadeId), "creds.json"));
    return true;
  } catch {
    return false;
  }
}

export async function aguardarEstadoConectado(
  unidadeId: string,
  timeoutMs = 12000,
): Promise<boolean> {
  const start = Date.now();

  while (Date.now() - start < timeoutMs) {
    if (getEstado(unidadeId) === "CONECTADO") {
      return true;
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }

  return getEstado(unidadeId) === "CONECTADO";
}

/** Tenta restaurar sessão a partir das credenciais em disco (ex.: outro worker do Next.js). */
export async function ensureSessaoAtiva(unidadeId: string): Promise<BaileysEstado> {
  if (getEstado(unidadeId) === "CONECTADO") {
    return "CONECTADO";
  }

  if (!(await authDirHasCreds(unidadeId))) {
    return "DESCONECTADO";
  }

  console.log("[WhatsApp] Restaurando sessão a partir de credenciais em disco:", unidadeId);
  await iniciarSessao(unidadeId);
  await aguardarEstadoConectado(unidadeId);
  return getEstado(unidadeId);
}

/** Limpa estado obsoleto no banco quando não há sessão em memória (ex.: após restart). */
export async function sincronizarEstadoAposRestart(unidadeId: string) {
  if (sessions.has(unidadeId)) {
    return;
  }

  await prisma.tenantSiteConfig.updateMany({
    where: { unidadeId, whatsappConectado: true },
    data: {
      whatsappConectado: false,
      whatsappNumero: null,
      whatsappConectadoEm: null,
    },
  });
}
