import { PetAvatar } from "@/components/tenant/pets/pet-avatar";
import { PetVacinasPanel } from "@/components/tenant/pets/pet-vacinas-panel";
import { TemperamentoBadge } from "@/components/tenant/pets/temperamento-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { Panel, PanelRows } from "@/components/ui/panel";
import { requireTenantUser } from "@/lib/auth-guards";
import { formatarHora } from "@/lib/agenda-date";
import { STATUS_AGENDAMENTO_LABELS } from "@/lib/agenda-status";
import { getNomeServicos } from "@/lib/agendamento-servicos";
import { formatarData } from "@/lib/format";
import { isVacinaAtrasada, labelPorte, labelSexo } from "@/lib/petshop";
import { resolvePetshopUnidade } from "@/lib/petshop-scope";
import { prisma } from "@/lib/prisma";
import { formatarTelefoneExibicao } from "@/lib/phone-mask";
import { getTenantBasePath } from "@/lib/tenant-paths";
import { resolveTenantHref } from "@/lib/tenant-href";
import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";

type PetFichaPageProps = {
  params: Promise<{ tenant: string; id: string }>;
};

export default async function PetFichaPage({ params }: PetFichaPageProps) {
  const { tenant, id } = await params;
  const { account } = await requireTenantUser(tenant);
  const unidade = await resolvePetshopUnidade(account.id);
  if (!unidade) notFound();

  const headersList = await headers();
  const basePath = getTenantBasePath(tenant, headersList, headersList.get("host"));

  const pet = await prisma.pet.findFirst({
    where: { id, unidadeId: unidade.id },
    include: {
      cliente: {
        select: { id: true, nome: true, telefone: true, email: true },
      },
      vacinas: { orderBy: { dataAplicacao: "desc" } },
      agendamentos: {
        include: {
          profissional: { select: { nome: true } },
          servico: true,
          itens: { include: { servico: true } },
        },
        orderBy: { dataHoraInicio: "desc" },
      },
    },
  });

  if (!pet) notFound();

  return (
    <main>
      <PageHeader
        voltar={{ href: resolveTenantHref(basePath, "/pets"), label: "Voltar para pets" }}
        title={pet.nome}
        description="Ficha do animal"
        actions={
          <Button
            href={resolveTenantHref(basePath, `/pets/${pet.id}/editar`)}
            variant="secondary"
          >
            Editar pet
          </Button>
        }
      />
      <div className="space-y-6">
      <Panel>
        <div className="flex items-center gap-4">
          <PetAvatar nome={pet.nome} fotoUrl={pet.fotoUrl} size="lg" />
          <div className="flex flex-wrap gap-2">
            <TemperamentoBadge temperamento={pet.temperamento} />
            {pet.vacinas.some((vacina) => isVacinaAtrasada(vacina.proximaDose)) ? (
              <Badge variant="error">Vacina atrasada</Badge>
            ) : null}
          </div>
        </div>
      </Panel>

      <Panel
        title="Tutor"
        action={
          <Link
            href={resolveTenantHref(basePath, `/clientes/${pet.cliente.id}/editar`)}
            className="text-sm font-medium text-foreground underline-offset-4 hover:underline"
          >
            Abrir ficha do tutor
          </Link>
        }
      >
        <p className="font-medium text-foreground">{pet.cliente.nome}</p>
        <p className="text-sm text-muted">
          {formatarTelefoneExibicao(pet.cliente.telefone)}
          {pet.cliente.email ? ` · ${pet.cliente.email}` : ""}
        </p>
      </Panel>

      <Panel title="Dados do pet">
        <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <dt className="text-sm text-muted">Raça</dt>
            <dd className="text-foreground">{pet.raca || "Não informada"}</dd>
          </div>
          <div>
            <dt className="text-sm text-muted">Porte</dt>
            <dd className="text-foreground">{labelPorte(pet.porte)}</dd>
          </div>
          <div>
            <dt className="text-sm text-muted">Peso</dt>
            <dd className="text-foreground">{pet.peso ? `${pet.peso} kg` : "—"}</dd>
          </div>
          <div>
            <dt className="text-sm text-muted">Nascimento</dt>
            <dd className="text-foreground">
              {pet.nascimento ? formatarData(pet.nascimento) : "—"}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-muted">Sexo</dt>
            <dd className="text-foreground">{labelSexo(pet.sexo)}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-sm text-muted">Alergias</dt>
            <dd className="text-foreground">{pet.alergias?.trim() || "Nenhuma registrada"}</dd>
          </div>
          {pet.observacoes?.trim() ? (
            <div className="sm:col-span-2">
              <dt className="text-sm text-muted">Observações</dt>
              <dd className="text-foreground">{pet.observacoes}</dd>
            </div>
          ) : null}
        </dl>
      </Panel>

      <PetVacinasPanel
        tenantSlug={tenant}
        petId={pet.id}
        vacinas={pet.vacinas}
      />

      <Panel title="Histórico de atendimentos" padded={false}>
        {pet.agendamentos.length === 0 ? (
          <EmptyState
            nicho="PETSHOP"
            titulo="Nenhum atendimento ainda"
            texto="Os banhos, tosas e consultas deste pet aparecem aqui."
          />
        ) : (
          <PanelRows>
            {pet.agendamentos.map((agendamento) => (
              <li key={agendamento.id} className="px-5 py-3">
                <p className="font-semibold text-foreground">
                  {formatarData(agendamento.dataHoraInicio)} ·{" "}
                  {formatarHora(agendamento.dataHoraInicio)}
                </p>
                <p className="text-sm text-muted">
                  {getNomeServicos(agendamento)} · {agendamento.profissional.nome}
                </p>
                <p className="mt-1 text-sm text-muted">
                  {STATUS_AGENDAMENTO_LABELS[agendamento.status]}
                </p>
              </li>
            ))}
          </PanelRows>
        )}
      </Panel>
      </div>
    </main>
  );
}
