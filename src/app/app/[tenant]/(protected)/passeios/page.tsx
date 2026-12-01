import { NovoAgendamentoBotao, PasseioMaisPet } from "@/components/tenant/passeio-mais-pet";
import { PetAlertaInline } from "@/components/tenant/pets/pet-alerta-inline";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { Panel, PanelRows } from "@/components/ui/panel";
import { formatarDataCurta, formatarHora, toDateKeyBR } from "@/lib/agenda-date";
import { requireTenantUser } from "@/lib/auth-guards";
import { cn } from "@/lib/cn";
import { ocupaVaga } from "@/lib/passeio-turno";
import { turnosDePasseio, type TurnoPasseio } from "@/lib/passeios-grupo";
import { resolveTenantHref } from "@/lib/tenant-href";
import { getTenantBasePath } from "@/lib/tenant-paths";
import { resolveQueryScope } from "@/lib/unidade-scope";
import type { Metadata } from "next";
import { headers } from "next/headers";

export const metadata: Metadata = { title: "Passeios em grupo" };

const DIAS = 7;

/** Passeios em grupo dos próximos 7 dias: cada turno com vagas, pets e alertas. */
export default async function PasseiosPage({
  params,
}: {
  params: Promise<{ tenant: string }>;
}) {
  const { tenant } = await params;
  const { account } = await requireTenantUser(tenant);
  const headersList = await headers();
  const basePath = getTenantBasePath(tenant, headersList, headersList.get("host"));
  const { unidadeId } = await resolveQueryScope(account.id);
  const hojeKey = toDateKeyBR(new Date());
  const agoraHora = formatarHora(new Date());
  const turnos = unidadeId ? await turnosDePasseio(unidadeId, hojeKey, DIAS) : [];

  const porDia = new Map<string, TurnoPasseio[]>();
  for (const t of turnos) porDia.set(t.dateKey, [...(porDia.get(t.dateKey) ?? []), t]);

  return (
    <main>
      <section>
        <PageHeader
          title="Passeios em grupo"
          description="Cada horário leva vários pets: vagas, quem vai e o alerta de cada pet."
          actions={
            <>
              <Button href={resolveTenantHref(basePath, "/catalogo")} variant="secondary">
                Vagas por passeio
              </Button>
              <NovoAgendamentoBotao tenantSlug={tenant} />
            </>
          }
        />

        {turnos.length === 0 ? (
          <Panel>
            <EmptyState
              nicho="PETSHOP"
              titulo={`Nenhum passeio nos próximos ${DIAS} dias`}
              texto="Quando um tutor agendar pelo site, ou você marcar na agenda, o passeio aparece aqui."
            />
          </Panel>
        ) : (
          <div className="space-y-6">
            {[...porDia.entries()].map(([dia, lista]) => (
              <Panel
                key={dia}
                title={
                  <span className="first-letter:uppercase">
                    {dia === hojeKey ? "Hoje" : formatarDataCurta(dia)}
                  </span>
                }
                padded={false}
              >
                <PanelRows>
                  {lista.map((t) => {
                    const cheio = t.ocupados >= t.capacidade;
                    return (
                      <li key={t.chave} className="px-5 py-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex min-w-0 items-baseline gap-3">
                            <p className="text-lg font-bold tabular-nums text-foreground">
                              {t.hora}
                            </p>
                            <p className="truncate text-[15px] font-semibold text-foreground">
                              {t.servicoNome}
                              <span className="font-normal text-aco"> · {t.profissionalNome}</span>
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-3">
                            <span className="text-sm font-semibold tabular-nums text-foreground">
                              {t.ocupados} de {t.capacidade} pets
                              <span className="ml-2 font-normal text-aco">
                                {cheio
                                  ? "Lotado"
                                  : `${t.capacidade - t.ocupados} ${t.capacidade - t.ocupados === 1 ? "vaga" : "vagas"}`}
                              </span>
                            </span>
                            <PasseioMaisPet
                              tenantSlug={tenant}
                              cheio={
                                cheio || t.dateKey < hojeKey || (t.dateKey === hojeKey && t.hora <= agoraHora)
                              }
                              rotulo={`Pôr pet no passeio das ${t.hora}`}
                              prefill={{
                                servicoIds: t.servicoId ? [t.servicoId] : [],
                                dateKey: t.dateKey,
                                horaInicio: t.hora,
                                profissionalId: t.profissionalId,
                              }}
                            />
                          </div>
                        </div>
                        <ul className="mt-2 space-y-1.5 border-l-2 border-border pl-3">
                          {t.pets.map((p) => (
                            <li
                              key={p.agendamentoId}
                              className={cn(!ocupaVaga(p.status) && "opacity-60")}
                            >
                              <p className="text-sm font-semibold text-foreground">
                                {p.petNome}
                                {p.petRaca ? (
                                  <span className="font-normal text-aco"> · {p.petRaca}</span>
                                ) : null}
                                {!ocupaVaga(p.status) ? (
                                  <span className="font-normal text-aco"> · cancelado</span>
                                ) : null}
                                <span className="font-normal text-aco">
                                  {" "}· Tutor: {p.tutorNome} · {p.tutorTelefone}
                                </span>
                              </p>
                              <PetAlertaInline
                                alergias={p.alergias}
                                observacoes={p.observacoes}
                                className="mt-0.5"
                              />
                            </li>
                          ))}
                        </ul>
                      </li>
                    );
                  })}
                </PanelRows>
              </Panel>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
