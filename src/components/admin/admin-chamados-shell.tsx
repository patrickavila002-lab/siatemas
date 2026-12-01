"use client"

import { AreaChamadoIcon } from "@/components/staff/area-chamado-icon"
import { cn } from "@/lib/cn"
import {
  AREA_CHAMADO_LABEL,
  PRIORIDADE_CHAMADO_COR,
  PRIORIDADE_CHAMADO_LABEL,
  STATUS_CHAMADO_COR,
  STATUS_CHAMADO_LABEL,
  codigoChamado,
  tempoRelativoCurto,
} from "@/lib/chamados-ui"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useMemo, useState } from "react"
import { toast } from "sonner"

type AbaFiltro =
  | "ABERTO"
  | "EM_ATENDIMENTO"
  | "AGUARDANDO_CLIENTE"
  | "RESOLVIDO"
  | "TODOS"

type ChamadoAdmin = {
  id: string
  titulo: string
  status: string
  prioridade: string
  areaDestino: string
  criadoEm: string | Date
  nomeAbridor: string
  emailAbridor?: string | null
  tipoAbridor: string
  cargoAbridor: string | null
  nicho: string | null
  atendente: { id: string; nome: string; cargo: string } | null
  _count: { mensagens: number }
  ultimaMensagem: { conteudo: string; criadoEm: string | Date } | null
}

type Profissional = { id: string; nome: string; cargo: string }

type Stats = {
  abertos: number
  emAtendimento: number
  aguardando: number
  resolvidos: number
  todos: number
  semAtendente: number
  totalAbertosAtivos: number
  tempoMedioHoras: number | null
  porArea: Record<string, number>
}

export function AdminChamadosShell({
  chamados,
  profissionais,
  stats,
}: {
  chamados: ChamadoAdmin[]
  profissionais: Profissional[]
  stats: Stats
}) {
  const router = useRouter()
  const [abaAtiva, setAbaAtiva] = useState<AbaFiltro>("ABERTO")
  const [areaFiltro, setAreaFiltro] = useState("TODAS")
  const [urgenciaFiltro, setUrgenciaFiltro] = useState("TODAS")
  const [profissionalFiltro, setProfissionalFiltro] = useState("TODOS")
  const [busca, setBusca] = useState("")
  const [pagina, setPagina] = useState(1)
  const [processando, setProcessando] = useState<string | null>(null)
  const PAGE_SIZE = 20

  const abas: { id: AbaFiltro; label: string; count: number }[] = [
    { id: "ABERTO", label: "Abertos", count: stats.abertos },
    { id: "EM_ATENDIMENTO", label: "Atend.", count: stats.emAtendimento },
    { id: "AGUARDANDO_CLIENTE", label: "Aguardar.", count: stats.aguardando },
    { id: "RESOLVIDO", label: "Resolv.", count: stats.resolvidos },
    { id: "TODOS", label: "Todos", count: stats.todos },
  ]

  const chamadosFiltrados = useMemo(() => {
    const termo = busca.trim().toLowerCase()
    return chamados.filter((c) => {
      const statusOk =
        abaAtiva === "TODOS"
          ? true
          : abaAtiva === "RESOLVIDO"
            ? c.status === "RESOLVIDO" || c.status === "FECHADO"
            : abaAtiva === "AGUARDANDO_CLIENTE"
              ? c.status === "AGUARDANDO_CLIENTE" ||
                c.status === "AGUARDANDO_INTERNO"
              : c.status === abaAtiva
      const areaOk =
        areaFiltro === "TODAS" || c.areaDestino === areaFiltro
      const urgenciaOk =
        urgenciaFiltro === "TODAS" || c.prioridade === urgenciaFiltro
      const profOk =
        profissionalFiltro === "TODOS"
          ? true
          : profissionalFiltro === "SEM"
            ? !c.atendente
            : c.atendente?.id === profissionalFiltro
      const buscaOk = termo
        ? [c.titulo, c.nomeAbridor, c.emailAbridor ?? "", c.ultimaMensagem?.conteudo ?? ""]
            .join(" ")
            .toLowerCase()
            .includes(termo)
        : true
      return statusOk && areaOk && urgenciaOk && profOk && buscaOk
    })
  }, [chamados, abaAtiva, areaFiltro, urgenciaFiltro, profissionalFiltro, busca])

  const totalPaginas = Math.max(1, Math.ceil(chamadosFiltrados.length / PAGE_SIZE))
  const paginaSegura = Math.min(pagina, totalPaginas)
  const chamadosPaginados = chamadosFiltrados.slice(
    (paginaSegura - 1) * PAGE_SIZE,
    paginaSegura * PAGE_SIZE,
  )

  useEffect(() => {
    setPagina(1)
  }, [abaAtiva, areaFiltro, urgenciaFiltro, profissionalFiltro, busca])

  async function atribuir(chamadoId: string, atendenteId: string) {
    setProcessando(chamadoId)
    const res = await fetch(`/api/atendimento/chamados/${chamadoId}/atribuir`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ atendenteId }),
    })
    if (res.ok) {
      toast.success("Chamado atribuído!")
      router.refresh()
    } else toast.error("Erro ao atribuir.")
    setProcessando(null)
  }

  async function mudarStatus(chamadoId: string, status: string) {
    setProcessando(chamadoId)
    const res = await fetch(`/api/atendimento/chamados/${chamadoId}/status`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    })
    if (res.ok) {
      toast.success("Status atualizado!")
      router.refresh()
    } else toast.error("Erro ao atualizar status.")
    setProcessando(null)
  }

  async function mudarPrioridade(chamadoId: string, prioridade: string) {
    setProcessando(chamadoId)
    const res = await fetch(
      `/api/atendimento/chamados/${chamadoId}/prioridade`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prioridade }),
      },
    )
    if (res.ok) {
      toast.success("Urgência atualizada!")
      router.refresh()
    } else toast.error("Erro ao atualizar urgência.")
    setProcessando(null)
  }

  async function encaminhar(chamadoId: string, areaDestino: string) {
    setProcessando(chamadoId)
    const res = await fetch(
      `/api/atendimento/chamados/${chamadoId}/encaminhar`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ areaDestino }),
      },
    )
    if (res.ok) {
      toast.success("Chamado encaminhado!")
      router.refresh()
    } else {
      const data = await res.json().catch(() => ({}))
      toast.error(
        typeof data.error === "string" ? data.error : "Erro ao encaminhar.",
      )
    }
    setProcessando(null)
  }

  const tempoMedioLabel =
    stats.tempoMedioHoras == null
      ? "—"
      : stats.tempoMedioHoras < 1
        ? `${Math.round(stats.tempoMedioHoras * 60)}min`
        : `${stats.tempoMedioHoras.toFixed(1)}h`

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Abertos ativos"
          value={String(stats.totalAbertosAtivos)}
        />
        <KpiCard
          label="Sem atendente"
          value={String(stats.semAtendente)}
          destaque={stats.semAtendente > 0}
        />
        <KpiCard label="Tempo médio 1ª resp." value={tempoMedioLabel} />
        <KpiCard
          label="Por área"
          value={
            Object.keys(stats.porArea).length === 0
              ? "—"
              : Object.entries(stats.porArea)
                  .map(
                    ([area, n]) =>
                      `${AREA_CHAMADO_LABEL[area] ?? area} ${n}`,
                  )
                  .join(" · ")
          }
          compact
        />
      </div>

      <div>
        <input
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar por assunto, cliente, e-mail ou última mensagem…"
          className="w-full max-w-xl rounded-lg border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-[#667491]"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1 border-b border-border">
          {abas.map((aba) => (
            <button
              key={aba.id}
              type="button"
              onClick={() => setAbaAtiva(aba.id)}
              className={cn(
                "flex items-center gap-2 border-b-2 px-3 py-3 text-[15px] font-medium transition-colors",
                abaAtiva === aba.id
                  ? "border-[var(--accent)] text-[var(--accent)]"
                  : "border-transparent text-muted hover:text-foreground",
              )}
            >
              {aba.label}
              {aba.count > 0 && (
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.5 text-[10px] font-bold",
                    abaAtiva === aba.id
                      ? "bg-[var(--accent)] text-white"
                      : "bg-border text-muted",
                  )}
                >
                  {aba.count}
                </span>
              )}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            value={areaFiltro}
            onChange={(e) => setAreaFiltro(e.target.value)}
            className="rounded-lg border border-border bg-surface px-3 py-2 text-[15px] text-foreground"
          >
            <option value="TODAS">Todas as áreas</option>
            {Object.entries(AREA_CHAMADO_LABEL).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <select
            value={urgenciaFiltro}
            onChange={(e) => setUrgenciaFiltro(e.target.value)}
            className="rounded-lg border border-border bg-surface px-3 py-2 text-[15px] text-foreground"
          >
            <option value="TODAS">Todas urgências</option>
            {Object.entries(PRIORIDADE_CHAMADO_LABEL).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <select
            value={profissionalFiltro}
            onChange={(e) => setProfissionalFiltro(e.target.value)}
            className="rounded-lg border border-border bg-surface px-3 py-2 text-[15px] text-foreground"
          >
            <option value="TODOS">Todos profissionais</option>
            <option value="SEM">Sem atendente</option>
            {profissionais.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nome} ({AREA_CHAMADO_LABEL[p.cargo] ?? p.cargo})
              </option>
            ))}
          </select>
        </div>
      </div>

      {chamadosFiltrados.length === 0 ? (
        <div className="admin-card admin-card--static p-10 text-center">
          <p className="font-semibold text-foreground text-[15px]">
            Nenhum chamado aqui
          </p>
          <p className="mt-1 text-[15px] text-muted">
            Ajuste os filtros ou aguarde novos chamados.
          </p>
        </div>
      ) : (
        <div className="admin-card admin-card--static space-y-3 p-4 sm:p-5">
          {chamadosPaginados.map((chamado) => (
            <div
              key={chamado.id}
              className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-card)] p-5"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <span className="text-[15px] font-semibold text-muted">
                      {codigoChamado(chamado.id)}
                    </span>
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-xs font-semibold",
                        PRIORIDADE_CHAMADO_COR[chamado.prioridade],
                      )}
                    >
                      {PRIORIDADE_CHAMADO_LABEL[chamado.prioridade] ??
                        chamado.prioridade}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[color-mix(in_srgb,var(--accent)_12%,transparent)] px-2.5 py-0.5 text-xs font-semibold text-[var(--accent)]">
                      <AreaChamadoIcon area={chamado.areaDestino} />
                      {AREA_CHAMADO_LABEL[chamado.areaDestino] ??
                        chamado.areaDestino}
                    </span>
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-xs font-semibold",
                        STATUS_CHAMADO_COR[chamado.status],
                      )}
                    >
                      {STATUS_CHAMADO_LABEL[chamado.status] ?? chamado.status}
                    </span>
                  </div>

                  <p className="text-[15px] font-semibold text-foreground">
                    {chamado.titulo}
                  </p>

                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[13px] text-muted">
                    <span>
                      {chamado.tipoAbridor}: {chamado.nomeAbridor}
                      {chamado.cargoAbridor
                        ? ` (${AREA_CHAMADO_LABEL[chamado.cargoAbridor] ?? chamado.cargoAbridor})`
                        : ""}
                      {chamado.nicho
                        ? ` · ${String(chamado.nicho).toLowerCase()}`
                        : ""}
                    </span>
                    <span>·</span>
                    <span>{tempoRelativoCurto(chamado.criadoEm)} atrás</span>
                    <span>·</span>
                    <span>
                      {chamado._count.mensagens}{" "}
                      {chamado._count.mensagens === 1
                        ? "mensagem"
                        : "mensagens"}
                    </span>
                    <span>·</span>
                    <span>
                      {chamado.atendente
                        ? `Atendido por: ${chamado.atendente.nome}`
                        : "Sem atendente"}
                    </span>
                  </div>

                  {chamado.ultimaMensagem && (
                    <p className="mt-2 truncate text-[15px] text-muted">
                      {chamado.ultimaMensagem.conteudo}
                    </p>
                  )}
                </div>

                <div className="flex shrink-0 flex-col gap-2 min-w-[140px]">
                  <Link
                    href={`/admin/chamados/${chamado.id}`}
                    className="rounded-lg border border-border px-3 py-1.5 text-center text-xs font-medium text-foreground transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
                  >
                    Abrir conversa
                  </Link>

                  {chamado.status !== "RESOLVIDO" &&
                    chamado.status !== "FECHADO" && (
                      <>
                        <select
                          value={chamado.prioridade}
                          disabled={processando === chamado.id}
                          onChange={(e) =>
                            mudarPrioridade(chamado.id, e.target.value)
                          }
                          className="rounded-lg border border-border bg-surface px-2 py-1.5 text-xs text-foreground outline-none"
                        >
                          {Object.entries(PRIORIDADE_CHAMADO_LABEL).map(
                            ([value, label]) => (
                              <option key={value} value={value}>
                                Urgência: {label}
                              </option>
                            ),
                          )}
                        </select>

                        <select
                          defaultValue=""
                          disabled={processando === chamado.id}
                          onChange={(e) => {
                            if (e.target.value) {
                              atribuir(chamado.id, e.target.value)
                              e.target.value = ""
                            }
                          }}
                          className="rounded-lg border border-border bg-surface px-2 py-1.5 text-xs text-muted outline-none"
                        >
                          <option value="">Atribuir...</option>
                          {profissionais
                            .filter(
                              (p) =>
                                p.cargo === chamado.areaDestino ||
                                p.cargo === "ADMIN",
                            )
                            .map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.nome}
                              </option>
                            ))}
                        </select>

                        <select
                          defaultValue=""
                          disabled={processando === chamado.id}
                          onChange={(e) => {
                            if (e.target.value) {
                              encaminhar(chamado.id, e.target.value)
                              e.target.value = ""
                            }
                          }}
                          className="rounded-lg border border-border bg-surface px-2 py-1.5 text-xs text-muted outline-none"
                        >
                          <option value="">Encaminhar...</option>
                          {Object.entries(AREA_CHAMADO_LABEL)
                            .filter(([k]) => k !== chamado.areaDestino)
                            .map(([value, label]) => (
                              <option key={value} value={value}>
                                {label}
                              </option>
                            ))}
                        </select>

                        <button
                          type="button"
                          onClick={() => mudarStatus(chamado.id, "RESOLVIDO")}
                          disabled={processando === chamado.id}
                          className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-600 disabled:opacity-60"
                        >
                          Resolver
                        </button>
                      </>
                    )}
                </div>
              </div>
            </div>
          ))}

          {totalPaginas > 1 ? (
            <div className="flex items-center justify-between border-t border-border pt-3 text-sm text-muted">
              <span>
                Página {paginaSegura} de {totalPaginas} · {chamadosFiltrados.length}{" "}
                chamado{chamadosFiltrados.length === 1 ? "" : "s"}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setPagina((p) => Math.max(1, p - 1))}
                  disabled={paginaSegura <= 1}
                  className="rounded-md border border-border px-3 py-1.5 text-sm font-medium disabled:opacity-40"
                >
                  Anterior
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setPagina((p) => Math.min(totalPaginas, p + 1))
                  }
                  disabled={paginaSegura >= totalPaginas}
                  className="rounded-md border border-border px-3 py-1.5 text-sm font-medium disabled:opacity-40"
                >
                  Próxima
                </button>
              </div>
            </div>
          ) : null}
        </div>
      )}
    </div>
  )
}

function KpiCard({
  label,
  value,
  destaque = false,
  compact = false,
}: {
  label: string
  value: string
  destaque?: boolean
  compact?: boolean
}) {
  return (
    <div
      className={cn(
        "admin-card px-4 py-3",
        destaque && "border-[color-mix(in_srgb,var(--color-warn,#b86b00)_40%,transparent)]",
      )}
    >
      <p className="text-xs font-medium uppercase tracking-widest text-muted">
        {label}
      </p>
      <p
        className={cn(
          "mt-1 font-semibold text-foreground",
          compact ? "text-[15px] leading-snug" : "text-2xl",
        )}
      >
        {value}
      </p>
    </div>
  )
}
