import { HotelAcoesCabecalho } from "@/components/tenant/agenda-reservas-board";
import { EstadiaAcoes } from "@/components/tenant/hospedagem/hospedagem-cliente";
import { PetAlertaInline } from "@/components/tenant/pets/pet-alerta-inline";
import { PageHeader } from "@/components/ui/page-header";
import { Panel, PanelRows } from "@/components/ui/panel";
import { formatarDataCurta, getMonthGrid, toDateKeyBR } from "@/lib/agenda-date";
import { requireTenantUser } from "@/lib/auth-guards";
import { cn } from "@/lib/cn";
import { formatarMoeda } from "@/lib/format";
import {
  diasFechados,
  estadiasDoDia,
  ocupacaoPorDia,
  type EstadiaResumo,
} from "@/lib/hospedagem";
import { prisma } from "@/lib/prisma";
import { resolveTenantHref } from "@/lib/tenant-href";
import { getTenantBasePath } from "@/lib/tenant-paths";
import { resolveQueryScope } from "@/lib/unidade-scope";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";

export const metadata: Metadata = { title: "Hospedagem" };

const MESES = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];
const SEMANA = ["D", "S", "T", "Q", "Q", "S", "S"];

/**
 * Hotel e creche: ocupação de cada dia do mês ("7 de 10", com cor quando
 * lota), e as entradas, saídas, hóspedes e creche do dia escolhido.
 */
export default async function HospedagemPage({
  params,
  searchParams,
}: {
  params: Promise<{ tenant: string }>;
  searchParams: Promise<{ mes?: string; dia?: string }>;
}) {
  const { tenant } = await params;
  const sp = await searchParams;
  const { account } = await requireTenantUser(tenant);
  const headersList = await headers();
  const basePath = getTenantBasePath(tenant, headersList, headersList.get("host"));
  const { unidadeId } = await resolveQueryScope(account.id);
  if (!unidadeId) notFound();

  const hojeKey = toDateKeyBR(new Date());
  const dia = sp.dia && /^\d{4}-\d{2}-\d{2}$/.test(sp.dia) ? sp.dia : hojeKey;
  const mes = sp.mes && /^\d{4}-\d{2}$/.test(sp.mes) ? sp.mes : dia.slice(0, 7);
  const [ano, mesNum] = mes.split("-").map(Number);
  const inicioMes = `${mes}-01`;
  const proximoMes = mesNum === 12 ? `${ano + 1}-01` : `${ano}-${String(mesNum + 1).padStart(2, "0")}`;
  const anteriorMes = mesNum === 1 ? `${ano - 1}-12` : `${ano}-${String(mesNum - 1).padStart(2, "0")}`;

  const diasDoMes = getMonthGrid(ano, mesNum).filter((k): k is string => Boolean(k));
  const [unidade, ocupacao, estadias, servicos, profissionais, fechados] = await Promise.all([
    prisma.unidade.findUniqueOrThrow({
      where: { id: unidadeId },
      select: { vagasHospedagem: true, vagasCreche: true },
    }),
    ocupacaoPorDia(unidadeId, inicioMes, `${proximoMes}-01`),
    estadiasDoDia(unidadeId, dia),
    prisma.servico.findMany({
      where: { unidadeId, ativo: true, tipo: { in: ["HOSPEDAGEM", "CRECHE"] } },
      orderBy: { tipo: "asc" },
      select: { id: true, nome: true, tipo: true, preco: true },
    }),
    prisma.profissional.findMany({
      where: { unidadeId, ativo: true },
      orderBy: { nome: "asc" },
      select: { id: true, nome: true },
    }),
    diasFechados(unidadeId, diasDoMes),
  ]);

  const link = (q: { mes?: string; dia?: string }) =>
    `${resolveTenantHref(basePath, "/hospedagem")}?${new URLSearchParams({ mes: q.mes ?? mes, ...(q.dia ? { dia: q.dia } : { dia }) })}`;

  const hospedagem = estadias.filter((e) => e.tipo === "HOSPEDAGEM");
  const checkins = hospedagem.filter((e) => e.checkinKey === dia);
  const checkouts = hospedagem.filter((e) => e.checkoutKey === dia);
  const hospedados = hospedagem.filter((e) => e.checkinKey < dia && e.checkoutKey > dia);
  const creche = estadias.filter((e) => e.tipo === "CRECHE");
  const ocDia = ocupacao.get(dia);
  const tituloDia = dia === hojeKey ? "Hoje" : formatarDataCurta(dia);

  return (
    <main>
      <section>
        <PageHeader
          title="Hospedagem e creche"
          description={`${unidade.vagasHospedagem} vagas por noite no hotel e ${unidade.vagasCreche} por dia na creche.`}
          actions={
            <HotelAcoesCabecalho
              tenantSlug={tenant}
              profissionais={profissionais.map((p) => ({ value: p.id, label: p.nome }))}
            />
          }
        />
        {servicos.length === 0 ? (
          <p className="mb-6 rounded-xl plataforma-aviso border-l-4 px-4 py-3 text-sm">
            Defina o preço da diária e da creche no{" "}
            <Link className="font-semibold underline" href={resolveTenantHref(basePath, "/catalogo")}>
              Catálogo
            </Link>{" "}
            para começar a receber reservas.
          </p>
        ) : null}

        <Panel
          title={`Ocupação · ${MESES[mesNum - 1]} ${ano}`}
          action={
            <div className="flex gap-1">
              <Link
                href={link({ mes: anteriorMes, dia: `${anteriorMes}-01` })}
                aria-label="Mês anterior"
                className="flex size-9 items-center justify-center rounded-full border border-concreto/12 text-foreground hover:bg-concreto/[0.05]"
              >
                <ChevronLeft className="size-4" aria-hidden />
              </Link>
              <Link
                href={link({ mes: proximoMes, dia: `${proximoMes}-01` })}
                aria-label="Próximo mês"
                className="flex size-9 items-center justify-center rounded-full border border-concreto/12 text-foreground hover:bg-concreto/[0.05]"
              >
                <ChevronRight className="size-4" aria-hidden />
              </Link>
            </div>
          }
        >
          <div className="grid grid-cols-7 gap-1 sm:gap-2">
            {SEMANA.map((d, i) => (
              <p key={i} className="pb-1 text-center text-xs font-semibold uppercase text-aco">
                {d}
              </p>
            ))}
            {getMonthGrid(ano, mesNum).map((key, i) => {
              if (!key) return <div key={`v-${i}`} />;
              const oc = ocupacao.get(key) ?? { hospedagem: 0, creche: 0 };
              const cheio = unidade.vagasHospedagem > 0 && oc.hospedagem >= unidade.vagasHospedagem;
              const crecheCheia = unidade.vagasCreche > 0 && oc.creche >= unidade.vagasCreche;
              const passado = key < hojeKey;
              const fechado = fechados.has(key);
              return (
                <Link
                  key={key}
                  href={link({ dia: key })}
                  aria-label={`${formatarDataCurta(key)}: ${fechado ? "fechado" : `${oc.hospedagem} de ${unidade.vagasHospedagem} no hotel, ${oc.creche} de ${unidade.vagasCreche} na creche${cheio ? ", lotado" : ""}`}`}
                  aria-current={key === dia ? "date" : undefined}
                  className={cn(
                    "flex min-h-16 min-w-0 flex-col rounded-lg border p-1 text-left transition sm:min-h-20 sm:p-2",
                    cheio
                      ? "border-foreground bg-foreground text-[var(--surface)]"
                      : oc.hospedagem > 0
                        ? "border-luz-servico/30 bg-luz-servico/10 text-foreground"
                        : "border-concreto/10 text-foreground",
                    key === dia && "ring-2 ring-foreground ring-offset-1",
                    passado && !cheio && "opacity-60",
                    fechado && "border-dashed bg-concreto/[0.06] text-aco",
                  )}
                >
                  <span className="text-xs font-bold sm:text-sm">{Number(key.slice(8))}</span>
                  {fechado ? (
                    <span className="text-[10px] font-semibold uppercase leading-tight sm:text-[11px]">Fechado</span>
                  ) : null}
                  <span className="mt-auto text-[11px] font-semibold leading-tight tabular-nums sm:text-sm">
                    <span className="sm:hidden">
                      {oc.hospedagem}/{unidade.vagasHospedagem}
                    </span>
                    <span className="hidden sm:inline">
                      {oc.hospedagem} de {unidade.vagasHospedagem}
                    </span>
                  </span>
                  {oc.creche > 0 ? (
                    <span
                      className={cn(
                        "hidden text-[11px] leading-tight tabular-nums sm:block",
                        cheio ? "text-[var(--surface)]" : crecheCheia ? "font-semibold text-foreground" : "text-aco",
                      )}
                    >
                      creche {oc.creche}/{unidade.vagasCreche}
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </div>
          <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-aco">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-3 rounded bg-foreground" aria-hidden /> Lotado
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-3 rounded bg-luz-servico/30" aria-hidden /> Com hóspedes
            </span>
            <span>Números: pets no hotel naquela noite.</span>
          </p>
        </Panel>
      </section>

      <section className="mt-6">
        <h2 className="mb-3 text-[15px] font-semibold text-foreground">
          <span className="first-letter:uppercase">{tituloDia}</span>
          <span className="ml-2 font-normal text-aco">
            Hotel: {ocDia?.hospedagem ?? 0} de {unidade.vagasHospedagem} · Creche:{" "}
            {ocDia?.creche ?? 0} de {unidade.vagasCreche}
          </span>
        </h2>
        <div className="grid gap-6 lg:grid-cols-2">
          <ListaEstadias titulo="Check-ins" vazio="Ninguém chega nesse dia." itens={checkins} tenant={tenant} />
          <ListaEstadias titulo="Check-outs" vazio="Ninguém sai nesse dia." itens={checkouts} tenant={tenant} />
          <ListaEstadias titulo="Hospedados" vazio="Nenhum pet no meio da estadia." itens={hospedados} tenant={tenant} />
          <ListaEstadias titulo="Creche" vazio="Nenhum pet na creche." itens={creche} tenant={tenant} />
        </div>
      </section>
    </main>
  );
}

const ddmm = (key: string) => `${key.slice(8, 10)}/${key.slice(5, 7)}`;

function ListaEstadias({
  titulo,
  vazio,
  itens,
  tenant,
}: {
  titulo: string;
  vazio: string;
  itens: EstadiaResumo[];
  tenant: string;
}) {
  return (
    <Panel title={`${titulo} (${itens.length})`} padded={false} aria-label={titulo}>
      {itens.length === 0 ? (
        <p className="px-5 py-6 text-center text-sm text-aco">{vazio}</p>
      ) : (
        <PanelRows>
          {itens.map((e) => (
            <li key={e.id} className="px-5 py-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-base font-semibold text-foreground">
                    {e.petNome}
                    {e.petRaca ? <span className="font-normal text-aco"> · {e.petRaca}</span> : null}
                  </p>
                  <p className="text-sm text-aco">
                    Tutor: {e.tutorNome} · {e.tutorTelefone}
                  </p>
                  <p className="text-sm text-aco">
                    {e.tipo === "HOSPEDAGEM"
                      ? `${ddmm(e.checkinKey)} às ${e.checkinHora} até ${ddmm(e.checkoutKey)}`
                      : `Creche · ${ddmm(e.checkinKey)}`}{" "}
                    · {formatarMoeda(e.valor)}
                  </p>
                </div>
                <EstadiaAcoes
                  tenantSlug={tenant}
                  id={e.id}
                  hospedado={e.hospedado}
                  saiu={e.saiu}
                  creche={e.tipo === "CRECHE"}
                />
              </div>
              <PetAlertaInline alergias={e.alergias} observacoes={e.observacoes} className="mt-2" />
              {e.instrucoes ? (
                <p className="mt-1 text-sm text-foreground">Instruções: {e.instrucoes}</p>
              ) : null}
            </li>
          ))}
        </PanelRows>
      )}
    </Panel>
  );
}
