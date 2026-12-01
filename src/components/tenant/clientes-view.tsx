"use client";

import { Panel } from "@/components/ui/panel";

import { buscarHistoricoCliente } from "@/actions/tenant/clientes";
import { ClienteAvatar } from "@/components/tenant/cliente-avatar";
import { ClienteHistoricoSheet } from "@/components/tenant/cliente-historico-sheet";
import { ClienteNotificarModal } from "@/components/tenant/cliente-notificar-modal";
import { resolveTenantHref } from "@/lib/tenant-href";
import { FaltaChefe, MarcaExemplo, ProvedorChefes, SimboloChefe, useChefes } from "@/components/chefes/chefe-ui";
import type { AcessoChefes } from "@/lib/chefes/painel/tipos";
import type { VitoriaTrato } from "@/lib/chefes/painel/trato-sumidos";
import { ClienteRecorrenciaBadge } from "@/components/tenant/cliente-recorrencia-badge";
import { TenantFilterPill } from "@/components/tenant/tenant-filter-pill";
import { Badge } from "@/components/ui/badge";
import { PANEL_INPUT_CLASS } from "@/components/ui/panel-input";
import { PremiumCard } from "@/components/ui/premium-card";
import { PremiumPagination } from "@/components/ui/premium-pagination";
import {
  PremiumEmptyState,
  PremiumTableShell,
  PREMIUM_TABLE_ACTIONS_COL,
} from "@/components/ui/premium-table";
import { resolverClienteRecorrenciaStatus } from "@/lib/cliente-recorrencia-status";
import { CLIENTES_CONFIG } from "@/lib/clientes-config";
import type { ClienteListItem } from "@/lib/clientes-listagem-shared";
import { buildClientesListagemUrl } from "@/lib/clientes-listagem-shared";
import {
  CLIENTE_SEGMENTO_LABELS,
  ORIGEM_CADASTRO_LABELS,
  type ClienteSegmento,
} from "@/lib/clientes-segmentacao";
import { isNichoEstetica } from "@/lib/nicho";
import { formatarData } from "@/lib/format";
import { formatarTelefoneExibicao } from "@/lib/phone-mask";
import { MessageCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, useTransition } from "react";

type ClienteHistoricoState = NonNullable<
  Awaited<ReturnType<typeof buscarHistoricoCliente>>
>;

type ClientesViewProps = {
  tenantSlug: string;
  basePath: string;
  clientesPath: string;
  segmento: ClienteSegmento;
  busca: string;
  page: number;
  totalPages: number;
  totalItems: number;
  clientes: ClienteListItem[];
  fichaClienteId?: string;
  fichaAba?: "historico" | "anamnese" | "termos" | "portfolio";
  nicho?: string | null;
  /** Limite de "sumido" do nicho (padroes-nicho). */
  diasSumido: number;
  /** Chefes no painel (Negociador Trato nos sumidos). */
  acessoChefes: AcessoChefes;
  /** Quem voltou depois da mensagem do Trato. */
  vitoriasTrato: VitoriaTrato[];
};

const dataVitoria = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit" });

/**
 * Faixa do Trato nos sumidos (sempre presente): vitória de quem voltou; senão
 * quantos esperam a mensagem; sem ninguém para chamar, o que falta e onde.
 */
function TratoNosSumidos({
  vitorias,
  total,
  busca,
  dias,
  atendimentosHref,
}: {
  vitorias: VitoriaTrato[];
  total: number;
  busca: string;
  dias: number;
  atendimentosHref: string;
}) {
  const { modo } = useChefes();
  const faixa = "border-b border-[var(--chefe-linha)] bg-[var(--chefe-suave)] px-5 py-3";
  if (modo === "real" && !vitorias.length && total === 0 && !busca) {
    return (
      <FaltaChefe
        id="trato"
        className={faixa}
        texto={`Ainda não tenho ninguém para chamar de volta. Registre os atendimentos e eu aviso quem passar de ${dias} dias sem voltar.`}
        rotulo="Registrar atendimentos"
        href={atendimentosHref}
      />
    );
  }
  if (!vitorias.length) {
    return (
      <div data-chefe="trato" className={`flex flex-wrap items-center justify-between gap-3 ${faixa}`}>
        <span className="inline-flex items-center gap-2 text-[15px] text-foreground">
          <span className="text-[var(--chefe)]">
            <SimboloChefe id="trato" tamanho={18} />
          </span>
          Toque em <strong className="font-semibold">Chamar de volta</strong> e eu escrevo a mensagem de cada um, pelo
          histórico de visitas.
        </span>
        <MarcaExemplo />
      </div>
    );
  }
  const mostrar = vitorias.slice(0, 4);
  return (
    <div data-chefe="trato" className={`chefe-vitoria flex flex-wrap items-center gap-x-4 gap-y-2 ${faixa}`}>
      <span className="inline-flex items-center gap-2 text-[15px] font-semibold text-[var(--chefe)]">
        <SimboloChefe id="trato" tamanho={18} />
        {vitorias.length === 1 ? "Voltou" : `${vitorias.length} voltaram`} depois da mensagem do Trato
      </span>
      <ul className="flex flex-wrap gap-2">
        {mostrar.map((v) => (
          <li
            key={v.clienteId}
            className="rounded-full border border-[var(--chefe-linha)] bg-surface px-3 py-1 text-[15px] text-foreground"
          >
            <strong className="font-semibold">{v.nome}</strong>{" "}
            <span className="tabular-nums text-muted">{dataVitoria.format(new Date(v.voltouEm))}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ClientesView({
  tenantSlug,
  basePath,
  clientesPath,
  segmento,
  busca,
  page,
  totalPages,
  totalItems,
  clientes,
  fichaClienteId,
  fichaAba = "historico",
  nicho,
  diasSumido,
  acessoChefes,
  vitoriasTrato,
}: ClientesViewProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const mostraNotificar =
    segmento === "sumidos" || segmento === "nao-voltaram";
  const [buscaLocal, setBuscaLocal] = useState(busca);
  const [historico, setHistorico] = useState<ClienteHistoricoState | null>(null);
  const [notificarCliente, setNotificarCliente] = useState<ClienteListItem | null>(
    null,
  );

  // Busca mudou pela URL: o campo acompanha.
  const [buscaVista, setBuscaVista] = useState(busca);
  if (busca !== buscaVista) {
    setBuscaVista(busca);
    setBuscaLocal(busca);
  }

  const navigate = useCallback(
    (params: { aba?: ClienteSegmento; q?: string; page?: number }) => {
      const href = buildClientesListagemUrl(clientesPath, {
        aba: params.aba ?? segmento,
        q: params.q ?? busca,
        page: params.page ?? 1,
      });

      startTransition(() => {
        router.push(href);
      });
    },
    [busca, clientesPath, router, segmento],
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      if (buscaLocal.trim() === busca.trim()) {
        return;
      }

      navigate({ q: buscaLocal, page: 1 });
    }, 300);

    return () => clearTimeout(timer);
  }, [busca, buscaLocal, navigate]);

  const visitasPeriodoLabel = `nos últimos ${CLIENTES_CONFIG.MESES_MELHORES_CLIENTES} meses`;

  async function handleOpenHistorico(clienteId: string) {
    const result = await buscarHistoricoCliente(tenantSlug, clienteId);

    if (result) {
      setHistorico(result);
    }
  }

  useEffect(() => {
    if (!fichaClienteId) return;
    // Abre a ficha uma vez ao chegar pelo aviso de atendimentos.
    let vivo = true;
    void buscarHistoricoCliente(tenantSlug, fichaClienteId).then((result) => {
      if (vivo && result) setHistorico(result);
    });
    return () => {
      vivo = false;
    };
  }, [fichaClienteId, tenantSlug]);

  function renderClienteIdentidade(cliente: ClienteListItem) {
    return (
      <div className="flex min-w-0 items-center gap-3">
        <ClienteAvatar nome={cliente.nome} size="sm" />
        <div className="min-w-0">
          <p className="truncate font-semibold text-foreground">{cliente.nome}</p>
          <p className="mt-0.5 truncate text-sm tabular-nums text-muted">
            {formatarTelefoneExibicao(cliente.telefone)}
          </p>
        </div>
      </div>
    );
  }

  function renderClienteCard(cliente: ClienteListItem) {
    const status = resolverClienteRecorrenciaStatus(cliente, segmento, diasSumido);

    return (
      <PremiumCard
        key={cliente.id}
        context="clientes"
        padding="sm"
        interactive
        hoverable
        onClick={() => handleOpenHistorico(cliente.id)}
      >
        <div className="flex items-start gap-3">
          <ClienteAvatar nome={cliente.nome} size="md" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <p className="font-semibold text-foreground">{cliente.nome}</p>
              <ClienteRecorrenciaBadge status={status} />
            </div>
            <p className="mt-1 text-sm tabular-nums text-muted">
              {formatarTelefoneExibicao(cliente.telefone)}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
              <span className="text-lg font-bold tabular-nums text-foreground">
                {cliente.totalVisitas}
                <span className="ml-1 text-sm font-medium text-muted">visitas</span>
              </span>
              {segmento === "melhores" ? (
                <span
                  className="text-sm font-semibold tabular-nums"
                  style={{ color: "var(--accent-clientes)" }}
                >
                  {cliente.visitasNoPeriodo ?? 0} {visitasPeriodoLabel}
                </span>
              ) : null}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted">
              <span>
                Última:{" "}
                {cliente.ultimaVisita
                  ? formatarData(new Date(cliente.ultimaVisita))
                  : "—"}
              </span>
              <Badge variant="neutral">
                {ORIGEM_CADASTRO_LABELS[cliente.criadoPor]}
              </Badge>
            </div>
          </div>
        </div>
        {mostraNotificar ? (
          <div className="mt-3 border-t border-border pt-3">
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                setNotificarCliente(cliente);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600/10 px-2.5 py-1.5 font-semibold text-emerald-700 transition-colors hover:bg-emerald-600/20 dark:text-emerald-400"
            >
              <MessageCircle className="size-4" aria-hidden />
              Chamar de volta
            </button>
          </div>
        ) : null}
      </PremiumCard>
    );
  }

  return (
    <ProvedorChefes acesso={acessoChefes}>
      <Panel padded={false}>
      {mostraNotificar ? (
        <TratoNosSumidos
          vitorias={vitoriasTrato}
          total={totalItems}
          busca={busca}
          dias={diasSumido}
          atendimentosHref={resolveTenantHref(basePath, "/atendimentos")}
        />
      ) : null}
      <div className="flex flex-col gap-4 border-b border-border px-5 py-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-wrap gap-2">
          {(Object.keys(CLIENTE_SEGMENTO_LABELS) as ClienteSegmento[]).map(
            (key) => (
              <TenantFilterPill
                key={key}
                active={segmento === key}
                onClick={() => navigate({ aba: key, page: 1 })}
              >
                {CLIENTE_SEGMENTO_LABELS[key]}
              </TenantFilterPill>
            ),
          )}
        </div>

        <div className="w-full max-w-sm">
          <label
            htmlFor="buscaCliente"
            className="sr-only"
          >
            Buscar cliente
          </label>
          <input
            id="buscaCliente"
            type="search"
            value={buscaLocal}
            onChange={(event) => setBuscaLocal(event.target.value)}
            placeholder="Buscar por nome ou telefone..."
            className={PANEL_INPUT_CLASS}
          />
        </div>
      </div>

      {isPending ? (
        <PremiumEmptyState>
          <p className="text-muted">Carregando clientes...</p>
        </PremiumEmptyState>
      ) : clientes.length === 0 ? (
        <PremiumEmptyState>
          <p className="text-muted">
            {isNichoEstetica(nicho)
              ? "Nenhuma cliente encontrada."
              : "Nenhum cliente encontrado."}
          </p>
        </PremiumEmptyState>
      ) : (
        <>
          <div className="space-y-3 md:hidden">
            {clientes.map((cliente) => renderClienteCard(cliente))}
          </div>

          <div className="hidden md:block">
            <PremiumTableShell context="clientes">
              <thead>
                <tr>
                  <th>Cliente</th>
                  <th className="text-right">Visitas</th>
                  <th>Status</th>
                  {segmento === "melhores" ? (
                    <th>
                      Últimos {CLIENTES_CONFIG.MESES_MELHORES_CLIENTES} meses
                    </th>
                  ) : null}
                  <th>Última visita</th>
                  <th>Origem</th>
                  {mostraNotificar ? (
                    <th className={PREMIUM_TABLE_ACTIONS_COL}>Ações</th>
                  ) : null}
                </tr>
              </thead>
              <tbody>
                {clientes.map((cliente) => {
                  const status = resolverClienteRecorrenciaStatus(
                    cliente,
                    segmento,
                    diasSumido,
                  );

                  return (
                    <tr
                      key={cliente.id}
                      className="cursor-pointer transition-shadow hover:shadow-sm"
                      onClick={() => handleOpenHistorico(cliente.id)}
                    >
                      <td>{renderClienteIdentidade(cliente)}</td>
                      <td className="text-right">
                        <span className="text-xl font-bold tabular-nums text-foreground">
                          {cliente.totalVisitas}
                        </span>
                      </td>
                      <td>
                        <ClienteRecorrenciaBadge status={status} />
                      </td>
                      {segmento === "melhores" ? (
                        <td
                          className="font-semibold tabular-nums"
                          style={{ color: "var(--accent-clientes)" }}
                        >
                          {cliente.visitasNoPeriodo ?? 0}
                        </td>
                      ) : null}
                      <td className="whitespace-nowrap text-muted">
                        {cliente.ultimaVisita
                          ? formatarData(new Date(cliente.ultimaVisita))
                          : "—"}
                      </td>
                      <td>
                        <Badge variant="neutral">
                          {ORIGEM_CADASTRO_LABELS[cliente.criadoPor]}
                        </Badge>
                      </td>
                      {mostraNotificar ? (
                        <td className={PREMIUM_TABLE_ACTIONS_COL}>
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              setNotificarCliente(cliente);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600/10 px-2.5 py-1.5 font-semibold text-emerald-700 transition-colors hover:bg-emerald-600/20 dark:text-emerald-400"
                          >
                            <MessageCircle className="size-4" aria-hidden />
                            Chamar de volta
                          </button>
                        </td>
                      ) : null}
                    </tr>
                  );
                })}
              </tbody>
            </PremiumTableShell>
          </div>

          <PremiumPagination
            page={page}
            totalPages={totalPages}
            totalItems={totalItems}
            onPrevious={() => navigate({ page: Math.max(1, page - 1) })}
            onNext={() => navigate({ page: Math.min(totalPages, page + 1) })}
          />
        </>
      )}

      </Panel>

      {historico ? (
        <ClienteHistoricoSheet
          basePath={basePath}
          cliente={historico.cliente}
          resumo={historico.resumo}
          historico={historico.historico}
          pets={historico.nicho === "PETSHOP" ? historico.pets : undefined}
          tenantSlug={tenantSlug}
          nicho={historico.nicho}
          temAnamnese={historico.temAnamnese}
          temTermo={historico.temTermo}
          abaInicial={fichaAba}
          onClose={() => setHistorico(null)}
        />
      ) : null}

      {notificarCliente ? (
        <ClienteNotificarModal
          tenantSlug={tenantSlug}
          clienteId={notificarCliente.id}
          nome={notificarCliente.nome}
          telefone={notificarCliente.telefone}
          nicho={nicho}
          onClose={() => setNotificarCliente(null)}
        />
      ) : null}
    </ProvedorChefes>
  );
}
