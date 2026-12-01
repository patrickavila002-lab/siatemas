"use client";

import { alternarModulo } from "@/actions/tenant/modulos";
import type { RegistroRapidoResultado } from "@/actions/tenant/registro-rapido";
import {
  MetaBarra,
  MetaCelebracao,
  MetaCriarModal,
  reaisInteiros,
  useCelebracaoPendente,
} from "@/components/tenant/metas-caixinha";
import {
  RegistroRapidoModal,
  precoCurto,
} from "@/components/tenant/registro-rapido-modal";
import { MissaoCard } from "@/components/tenant/dashboard/missao-card";
import { SaudacaoTopo } from "@/components/tenant/dashboard/saudacao-topo";
import { PainelSemanaBarras } from "@/components/tenant/painel-semana-barras";
import { Button } from "@/components/ui/button";
import type { ModoOperacao } from "@/generated/prisma/client";
import { cn } from "@/lib/cn";
import { EmptyState } from "@/components/ui/empty-state";
import { Panel, PanelGrid, PanelRows } from "@/components/ui/panel";
import { MODULOS, type Modulo } from "@/lib/modulos-unidade";
import type { PainelClima } from "@/lib/painel-clima";
import type { Missao, MissaoAcao } from "@/lib/missao-dashboard";
import type {
  PainelDinheiroData,
  PendenciasDashboard,
  ServicoRegistro,
} from "@/lib/painel-dinheiro";
import { resolveTenantHref } from "@/lib/tenant-href";
import { BotoesDoDia, useHorarioAcoes } from "@/components/tenant/painel-agenda-acoes";
import { PetAlertaIcone } from "@/components/tenant/pets/pet-alerta-inline";
import { MetaProgresso } from "@/components/tenant/meta-progresso";
import { Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
import { toast } from "sonner";

/**
 * Painel "dinheiro primeiro" da barbearia vinda do diagnóstico: em 1 segundo
 * o dono vê quanto fez hoje, na semana e no mês; o botão de registrar é a
 * ação nº 1; metas e dica ficam do lado.
 */

type Celebracao = { metaId: string; nome: string; dias: number };

export function PainelDinheiro({
  basePath,
  tenantSlug,
  modo,
  data,
  servicos,
  ritmoDiario,
  modulosAtivos,
  projecao,
  nome,
  clima,
  missao,
  pendencias,
  lateral,
  norte,
}: {
  basePath: string;
  tenantSlug: string;
  modo: ModoOperacao;
  data: PainelDinheiroData;
  servicos: ServicoRegistro[];
  ritmoDiario: number;
  modulosAtivos: string[];
  /** Card "Projeção do diagnóstico" (renderizado no servidor). */
  projecao?: ReactNode;
  /** Nome pra saudação ("Boa tarde, Matheus"). */
  nome: string;
  clima: PainelClima;
  /** Próxima ação sugerida (uma por vez); null = nada a sugerir. */
  missao: Missao | null;
  /** Avisos acima dos números (agenda do dia, planos, estoque). */
  pendencias?: PendenciasDashboard;
  /** Topo da coluna da direita (ex.: "Seu site está no ar"). */
  lateral?: ReactNode;
  /** Norte dos chefes: entra no lugar da Dica e da missão "semana completa". */
  norte?: ReactNode;
}) {
  const router = useRouter();
  const [registro, setRegistro] = useState<null | { ontem: boolean }>(null);
  const [criarMeta, setCriarMeta] = useState(false);
  const [celebracaoRegistro, setCelebracao] = useState<Celebracao | null>(null);
  const [autoDispensada, setAutoDispensada] = useState(false);
  const [ativando, setAtivando] = useState<string | null>(null);
  const [, start] = useTransition();
  const { meta } = data;
  const semReceita =
    data.receita.hoje === 0 &&
    data.receita.semana === 0 &&
    data.receita.mes === 0;
  const desligados = MODULOS.filter((m) => !modulosAtivos.includes(m.id));
  // Meta batida fora do registro rápido (ex.: receita lançada no Financeiro).
  const pendente = useCelebracaoPendente(meta);
  const celebracao = celebracaoRegistro ?? (autoDispensada ? null : pendente);
  function fecharCelebracao() {
    setCelebracao(null);
    setAutoDispensada(true);
  }

  function aoRegistrar(r: RegistroRapidoResultado) {
    setRegistro(null);
    toast.success(r.message);
    router.refresh();
    if (r.metaConquistada && meta) {
      setCelebracao({ metaId: meta.id, ...r.metaConquistada });
    }
  }

  function ativar(m: Modulo) {
    setAtivando(m.id);
    start(async () => {
      const r = await alternarModulo(tenantSlug, m.id, true);
      setAtivando(null);
      if (!r.success) {
        toast.error(r.message);
        return;
      }
      toast.success(r.message);
      router.push(resolveTenantHref(basePath, m.subpath));
    });
  }

  function acaoMissao(acao: MissaoAcao) {
    if (acao === "registrar") setRegistro({ ontem: false });
    else if (acao === "criar-meta") setCriarMeta(true);
    else if (acao === "montar-site") router.push(resolveTenantHref(basePath, "/meu-site"));
    else {
      const modulo = MODULOS.find((m) => m.id === "produtos");
      if (modulo) ativar(modulo);
    }
  }

  const metasHref = resolveTenantHref(basePath, "/metas");
  const concluidos = data.itensHoje.filter((i) => i.status === "COMPARECEU");

  const acaoPrincipal =
    modo === "AGENDAMENTO" ? (
      <BotoesDoDia tenantSlug={tenantSlug} />
    ) : (
      <button
        type="button"
        onClick={() => setRegistro({ ontem: false })}
        className="plataforma-btn-coral h-11 gap-2 px-5"
      >
        <Plus className="size-4" strokeWidth={2.5} aria-hidden />
        Registrar atendimento
      </button>
    );

  return (
    <main className="painel-page text-base">
      <SaudacaoTopo nome={nome} clima={clima} acoes={acaoPrincipal} />

      <PanelGrid
        lateral={
          <>
            {lateral}
            {projecao ? (
              <Panel title="Projeção do diagnóstico">
                {projecao}
                {data.realVsProjecao !== null ? (
                  <p className="mt-3 border-t border-border pt-3 text-center text-sm text-aco">
                    Real vs projeção (7 dias):{" "}
                    <strong
                      className={cn(
                        "tabular-nums",
                        data.realVsProjecao >= 0
                          ? "plataforma-texto-sucesso"
                          : "plataforma-texto-perigo",
                      )}
                    >
                      {data.realVsProjecao > 0 ? "+" : ""}
                      {data.realVsProjecao}%
                    </strong>
                  </p>
                ) : null}
              </Panel>
            ) : null}
            <Panel
              title="Meta ativa"
              action={
                meta && !meta.conquistadaEm ? (
                  <Link
                    href={metasHref}
                    className="text-sm font-medium text-foreground underline-offset-4 hover:underline"
                  >
                    Ver detalhes →
                  </Link>
                ) : null
              }
              footer={
                meta && !meta.conquistadaEm ? null : (
                  <Button variant="secondary" size="sm" onClick={() => setCriarMeta(true)}>
                    Criar minha meta
                  </Button>
                )
              }
            >
              {meta && !meta.conquistadaEm ? (
                <MetaProgresso tenantSlug={tenantSlug} meta={meta} compacto metasHref={metasHref} />
              ) : (
                <>
                  <p className="font-semibold text-foreground">
                    Tem algo que você quer comprar pra barbearia?
                  </p>
                  <p className="mt-1 text-sm text-aco">
                    Cadeira nova, máquina de corte, reforma — crie uma meta e veja
                    em quantos dias de trabalho você chega lá.
                  </p>
                </>
              )}
            </Panel>
            {norte ? null : (
            <Panel
              title="Dica da Vellum IA"
              footer={
                data.dica.botao ? (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setRegistro({ ontem: true })}
                  >
                    {data.dica.botao.rotulo}
                  </Button>
                ) : null
              }
            >
              <p className="text-[15px] leading-relaxed text-foreground">
                {data.dica.texto}
              </p>
            </Panel>
            )}
          </>
        }
      >
        {norte}
        {missao && !(norte && missao.id === "semana-completa") ? (
          <MissaoCard
            key={missao.id}
            tenantSlug={tenantSlug}
            missao={missao}
            ocupado={ativando !== null}
            onAcao={acaoMissao}
          />
        ) : null}
        {pendencias ? (
          <PendenciasAvisos basePath={basePath} pendencias={pendencias} />
        ) : null}

        <Panel
          title="Receita"
          action={
            meta && !meta.conquistadaEm ? null : (
              <button
                type="button"
                onClick={() => setCriarMeta(true)}
                className="text-sm font-medium text-foreground underline-offset-4 hover:underline"
              >
                {meta?.conquistadaEm ? "Criar a próxima meta →" : "Criar minha primeira meta →"}
              </button>
            )
          }
        >
          <ReceitaNumeros data={data} />
          {semReceita ? (
            <p className="mt-3 text-sm text-aco">
              Registre seu primeiro atendimento e veja o dinheiro aparecer
              aqui em tempo real.
            </p>
          ) : null}
          {meta && !meta.conquistadaEm ? (
            <Link
              href={metasHref}
              className="mt-5 flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3"
            >
              <MetaBarra
                percentual={meta.percentual}
                className="h-2.5 rounded-md sm:flex-1"
              />
              <span className="shrink-0 text-[13px] tabular-nums text-aco">
                <strong className="font-semibold text-foreground">
                  {reaisInteiros(meta.acumulado)}
                </strong>{" "}
                / {reaisInteiros(meta.valorTotal)} ({meta.nome})
              </span>
            </Link>
          ) : null}
        </Panel>

        <Panel
          title={
            concluidos.length > 0
              ? `Hoje · ${concluidos.length} ${concluidos.length === 1 ? "atendimento" : "atendimentos"}`
              : "Hoje"
          }
          padded={false}
        >
          <ItensHoje
            tenantSlug={tenantSlug}
            itens={data.itensHoje}
            vazio="Nenhum atendimento hoje"
            vazioTexto="Registre o primeiro e veja a receita do dia subir."
            vazioAcao={
              <Button size="sm" onClick={() => setRegistro({ ontem: false })}>
                Registrar atendimento
              </Button>
            }
          />
        </Panel>

        <CrescaCard
          titulo="Cresça sua barbearia"
          desligados={desligados}
          ativando={ativando}
          onAtivar={ativar}
        />
      </PanelGrid>

      {registro ? (
        <RegistroRapidoModal
          tenantSlug={tenantSlug}
          servicos={servicos}
          ontem={registro.ontem}
          onClose={() => setRegistro(null)}
          onRegistrado={aoRegistrar}
        />
      ) : null}
      {criarMeta ? (
        <MetaCriarModal
          tenantSlug={tenantSlug}
          ritmoDiario={ritmoDiario}
          onClose={() => setCriarMeta(false)}
        />
      ) : null}
      {celebracao ? (
        <MetaCelebracao
          tenantSlug={tenantSlug}
          metaId={celebracao.metaId}
          nome={celebracao.nome}
          dias={celebracao.dias}
          onClose={fecharCelebracao}
          onCriarProxima={() => {
            fecharCelebracao();
            setCriarMeta(true);
          }}
        />
      ) : null}
    </main>
  );
}

/** Hoje / Semana / Mês e as barras da semana. */
export function ReceitaNumeros({ data }: { data: PainelDinheiroData }) {
  return (
    <>
      <dl className="grid grid-cols-3 divide-x divide-concreto/10">
        {(
          [
            ["Hoje", data.receita.hoje],
            ["Semana", data.receita.semana],
            ["Mês", data.receita.mes],
          ] as const
        ).map(([rotulo, valor], i) => (
          <div
            key={rotulo}
            className={cn("min-w-0", i > 0 && "pl-3 sm:pl-6")}
          >
            <dt className="text-xs font-semibold uppercase tracking-[0.1em] text-aco">
              {rotulo}
            </dt>
            <dd className="mt-1 truncate text-2xl font-bold tabular-nums text-foreground lg:text-[32px] lg:leading-tight">
              {reaisInteiros(valor)}
            </dd>
          </div>
        ))}
      </dl>
      <PainelSemanaBarras
        valores={data.receitaSemanaPorDia}
        hojeIndice={data.diaHojeIndice}
      />
    </>
  );
}

/** Lista do dia: hora, cliente (e pet), serviço e valor. */
export function ItensHoje({
  itens,
  vazio,
  vazioTexto,
  vazioAcao,
  nicho,
  tenantSlug,
}: {
  itens: PainelDinheiroData["itensHoje"];
  vazio: string;
  vazioTexto?: string;
  vazioAcao?: ReactNode;
  nicho?: string | null;
  /** Com ele, tocar na linha abre o detalhe com as ações (Remarcar, Cancelar…). */
  tenantSlug?: string;
}) {
  const acoes = useHorarioAcoes(tenantSlug ?? "");
  if (itens.length === 0) {
    return <EmptyState titulo={vazio} texto={vazioTexto} acao={vazioAcao} nicho={nicho} />;
  }
  // Crescente; o próximo (primeiro ainda não atendido a partir de agora) em destaque.
  const ordenados = [...itens].sort((a, b) => a.hora.localeCompare(b.hora));
  const agora = new Intl.DateTimeFormat("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "America/Sao_Paulo",
  }).format(new Date());
  const pendentes = ordenados.filter((i) => i.status !== "COMPARECEU");
  const proximo = pendentes.find((i) => i.hora >= agora) ?? pendentes[pendentes.length - 1];
  return (
    <>
      <PanelRows>
        {ordenados.map((item) => {
          const destaque = proximo?.id === item.id;
          const conteudo = (
            <>
              <span
                className={cn(
                  "w-12 shrink-0 text-sm tabular-nums",
                  destaque ? "font-bold text-foreground" : "text-aco",
                )}
              >
                {item.hora}
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5 truncate font-medium text-foreground">
                  <span className="truncate">
                    {item.petNome ? `${item.petNome} · ${item.clienteNome}` : item.clienteNome}
                  </span>
                  {item.petNome ? (
                    <PetAlertaIcone alergias={item.petAlergias ?? null} observacoes={item.petObservacoes ?? null} />
                  ) : null}
                  {destaque ? (
                    <span className="shrink-0 rounded-full bg-accent/15 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-accent">
                      Próximo
                    </span>
                  ) : null}
                </p>
                <p className="truncate text-sm text-aco">
                  {item.servico}
                  {item.status !== "COMPARECEU" ? " · agendado" : ""}
                </p>
              </div>
              <span
                className={cn(
                  "shrink-0 font-semibold tabular-nums",
                  item.status === "COMPARECEU" ? "plataforma-texto-sucesso" : "text-aco",
                )}
              >
                {item.status === "COMPARECEU" ? "+ " : ""}
                {precoCurto(item.valor)}
              </span>
            </>
          );
          return (
            <li key={item.id} className={cn(destaque && "bg-accent/[0.06]")}>
              {tenantSlug ? (
                <button
                  type="button"
                  disabled={acoes.carregando}
                  onClick={() => acoes.abrir(item.id)}
                  className="flex w-full items-center gap-4 px-5 py-3 text-left transition-colors hover:bg-concreto/[0.03]"
                  aria-label={`Horário de ${item.petNome ?? item.clienteNome} às ${item.hora}`}
                >
                  {conteudo}
                </button>
              ) : (
                <div className="flex items-center gap-4 px-5 py-3">{conteudo}</div>
              )}
            </li>
          );
        })}
      </PanelRows>
      {tenantSlug ? acoes.elementos : null}
    </>
  );
}

/** Módulos desligados com o botão de ativar (some quando está tudo ligado). */
export function CrescaCard({
  titulo,
  desligados,
  ativando,
  onAtivar,
}: {
  titulo: string;
  desligados: readonly Modulo[];
  ativando: string | null;
  onAtivar: (m: Modulo) => void;
}) {
  return desligados.length > 0 ? (
    <Panel title={titulo} padded={false}>
      <p className="border-b border-border px-5 py-3 text-sm text-aco">
        Ligue só o que fizer sentido. Dá pra desligar depois.
      </p>
      <PanelRows>
        {desligados.map((m) => (
          <li key={m.id} className="flex items-center gap-4 px-5 py-4">
            <span className="shrink-0 text-[28px] leading-none" aria-hidden>
              {m.icone}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-semibold text-foreground">{m.nome}</p>
              <p className="mt-0.5 text-sm leading-relaxed text-aco">{m.frase}</p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              className="shrink-0"
              disabled={ativando !== null}
              onClick={() => onAtivar(m)}
            >
              {ativando === m.id ? "Ativando…" : "Ativar"}
            </Button>
          </li>
        ))}
      </PanelRows>
    </Panel>
  ) : null;
}

/** Pendências do dia: só aparece o que tem; sem nada, não ocupa espaço. */
export function PendenciasAvisos({
  basePath,
  pendencias,
}: {
  basePath: string;
  pendencias: PendenciasDashboard;
}) {
  const plural = (n: number, um: string, varios: string) => (n === 1 ? um : varios);
  const avisos = [
    pendencias.agendamentosHoje > 0 && {
      icone: "📅",
      texto: `Você tem ${pendencias.agendamentosHoje} ${plural(pendencias.agendamentosHoje, "agendamento", "agendamentos")} hoje`,
      href: resolveTenantHref(basePath, "/agenda"),
    },
    pendencias.planosSolicitados > 0 && {
      icone: "📋",
      texto: `${pendencias.planosSolicitados} ${plural(pendencias.planosSolicitados, "cliente solicitou", "clientes solicitaram")} plano`,
      href: resolveTenantHref(basePath, "/clube"),
    },
    pendencias.produtosEstoqueBaixo > 0 && {
      icone: "🧴",
      texto: `${pendencias.produtosEstoqueBaixo} ${plural(pendencias.produtosEstoqueBaixo, "produto", "produtos")} com estoque baixo`,
      href: resolveTenantHref(basePath, "/catalogo?tab=produtos"),
    },
  ].filter((a): a is { icone: string; texto: string; href: string } => Boolean(a));

  if (avisos.length === 0) return null;
  return (
    <ul className="mt-5 space-y-2" aria-label="Pendências">
      {avisos.map((a) => (
        <li key={a.href}>
          <Link
            href={a.href}
            className="plataforma-aviso flex min-h-10 items-center gap-3 rounded-lg border-l-4 px-3 py-2 text-sm transition"
          >
            <span aria-hidden>{a.icone}</span>
            <span className="min-w-0 flex-1 truncate">{a.texto}</span>
            <span className="shrink-0 font-semibold" aria-hidden>
              →
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
