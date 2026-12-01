"use client"

import { useState, useRef, useEffect } from "react"
import { cn } from "@/lib/cn"
import { EVENTO_ABRIR_SUPORTE } from "@/components/layout/tenant-sidebar"

type Mensagem = {
  role: "user" | "assistant"
  content: string
}

type TenantChatProps = {
  bloqueado: boolean
  nomeNegocio: string
  nicho: string
}

export function TenantChat({ bloqueado, nomeNegocio, nicho }: TenantChatProps) {
  const [aberto, setAberto] = useState(false)
  const [mensagens, setMensagens] = useState<Mensagem[]>([])
  const [input, setInput] = useState("")
  const [carregando, setCarregando] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [mensagens])

  // "Suporte" no menu abre o chat sem sair do subdomínio.
  useEffect(() => {
    const abrir = () => setAberto(true)
    window.addEventListener(EVENTO_ABRIR_SUPORTE, abrir)
    return () => window.removeEventListener(EVENTO_ABRIR_SUPORTE, abrir)
  }, [])

  async function enviar() {
    const texto = input.trim()
    if (!texto || carregando) return

    const novasMensagens: Mensagem[] = [
      ...mensagens,
      { role: "user", content: texto },
    ]
    setMensagens(novasMensagens)
    setInput("")
    setCarregando(true)

    try {
      const res = await fetch("/api/tenant-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mensagens: novasMensagens, nomeNegocio, nicho }),
      })
      const data = await res.json()
      setMensagens((prev) => [
        ...prev,
        { role: "assistant", content: data.resposta ?? "Erro ao processar." },
      ])
    } catch {
      setMensagens((prev) => [
        ...prev,
        { role: "assistant", content: "Erro ao conectar. Tente novamente." },
      ])
    } finally {
      setCarregando(false)
    }
  }

  const NICHO_GREETING: Record<string, string> = {
    BARBEARIA: "Como posso ajudar sua barbearia hoje?",
    ACADEMIA: "Como posso ajudar sua academia hoje?",
    PETSHOP: "Como posso ajudar seu pet shop hoje?",
    ESTETICA: "Como posso ajudar sua estética hoje?",
  }

  const greeting = NICHO_GREETING[nicho] ?? "Como posso ajudar hoje?"

  return (
    <div className="tenant-chat fixed bottom-[calc(env(safe-area-inset-bottom)+1rem)] right-4 z-40 flex flex-col items-end gap-3 md:bottom-6 md:right-6">
      {aberto && (
        <div className="w-[min(20rem,calc(100vw-2rem))] rounded-2xl border border-[var(--color-border-primary)] bg-[var(--color-background-primary)] shadow-[0_8px_32px_rgba(0,0,0,0.2)] overflow-hidden flex flex-col">
          <div className="flex items-center justify-between bg-[var(--accent)] px-4 py-3">
            <div className="flex items-center gap-2">
              <img src="/k-icon.png" alt="K" className="h-7 w-7 object-contain" />
              <div>
                <p className="text-sm font-semibold text-white">Assistente Vellum IA</p>
                <p className="text-xs text-white/70">IA para o seu negócio</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setAberto(false)}
              className="text-white/70 hover:text-white text-lg leading-none"
            >
              ×
            </button>
          </div>

          {bloqueado ? (
            <div className="flex flex-col items-center justify-center gap-4 p-6 text-center">
              <p className="text-3xl">🔒</p>
              <p className="text-sm font-semibold text-[var(--color-text-primary)]">
                Assistente inteligente
              </p>
              <p className="text-sm text-[var(--color-text-secondary)]">
                Disponível para assinantes. Assine um plano para desbloquear.
              </p>
              <a
                href={`${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/precos`}
                className="btn-primary rounded-lg px-4 py-2 text-sm font-semibold"
              >
                Ver planos →
              </a>
            </div>
          ) : (
            <>
              <div className="flex-1 overflow-y-auto p-4 space-y-3 max-h-72">
                {mensagens.length === 0 && (
                  <div className="text-center py-4">
                    <p className="text-sm text-[var(--color-text-secondary)]">{greeting}</p>
                  </div>
                )}
                {mensagens.map((msg, i) => (
                  <div
                    key={i}
                    className={cn(
                      "max-w-[85%] rounded-2xl px-3 py-2 text-sm",
                      msg.role === "user"
                        ? "ml-auto bg-[var(--accent)] text-[var(--accent-contrast)] rounded-br-sm"
                        : "bg-[var(--color-background-secondary)] text-[var(--color-text-primary)] rounded-bl-sm",
                    )}
                  >
                    {msg.role === "assistant"
                      ? msg.content.split("\n").map((linha, j, arr) => (
                          <span key={j}>
                            {linha}
                            {j < arr.length - 1 && <br />}
                          </span>
                        ))
                      : msg.content}
                  </div>
                ))}
                {carregando && (
                  <div className="max-w-[85%] rounded-2xl rounded-bl-sm bg-[var(--color-background-secondary)] px-3 py-2 text-sm text-[var(--color-text-secondary)]">
                    Digitando...
                  </div>
                )}
                <div ref={bottomRef} />
              </div>

              <div className="border-t border-[var(--color-border-primary)] p-3 flex gap-2">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && enviar()}
                  placeholder="Pergunte algo..."
                  className="flex-1 rounded-xl border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] px-3 py-2 text-sm text-[var(--color-text-primary)] outline-none focus:border-[var(--accent)] placeholder:text-[var(--color-text-tertiary)]"
                />
                <button
                  type="button"
                  onClick={enviar}
                  disabled={carregando || !input.trim()}
                  className="btn-primary rounded-xl px-3 py-2 text-sm font-semibold disabled:opacity-50"
                >
                  →
                </button>
              </div>
            </>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={() => setAberto(!aberto)}
        className="btn-primary relative flex size-12 items-center justify-center shadow-[0_4px_16px_rgba(0,0,0,0.18)] transition md:size-14"
        style={{ borderRadius: "18px 18px 4px 18px" }}
        aria-label="Abrir assistente"
      >
        {aberto ? (
          <span className="text-2xl font-light leading-none text-white">×</span>
        ) : (
          <img src="/k-icon.png" alt="K" className="h-7 w-7 object-contain" />
        )}
      </button>
    </div>
  )
}
