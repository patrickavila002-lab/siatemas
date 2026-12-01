import { PetsListView } from "@/components/tenant/pets/pets-list-view";
import { PetsWelcomeExperience } from "@/components/tenant/pets-welcome-experience";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { requireTenantUser } from "@/lib/auth-guards";
import { petTemVacinaAtrasada } from "@/lib/petshop";
import { resolvePetshopUnidade } from "@/lib/petshop-scope";
import { prisma } from "@/lib/prisma";
import { getTenantBasePath } from "@/lib/tenant-paths";
import { resolveTenantHref } from "@/lib/tenant-href";
import { headers } from "next/headers";
import { notFound } from "next/navigation";

type PetsPageProps = {
  params: Promise<{ tenant: string }>;
  searchParams: Promise<{ q?: string }>;
};

export default async function PetsPage({ params, searchParams }: PetsPageProps) {
  const { tenant } = await params;
  const { q } = await searchParams;
  const { account } = await requireTenantUser(tenant);
  const unidade = await resolvePetshopUnidade(account.id);
  if (!unidade) notFound();

  const headersList = await headers();
  const basePath = getTenantBasePath(tenant, headersList, headersList.get("host"));
  const busca = q?.trim() ?? "";

  const pets = await prisma.pet.findMany({
    where: {
      unidadeId: unidade.id,
      ...(busca
        ? {
            OR: [
              { nome: { contains: busca, mode: "insensitive" } },
              { cliente: { nome: { contains: busca, mode: "insensitive" } } },
            ],
          }
        : {}),
    },
    include: {
      cliente: { select: { nome: true } },
      vacinas: { select: { proximaDose: true } },
    },
    orderBy: { nome: "asc" },
  });

  if (!busca && pets.length === 0) {
    return (
      <main>
        <PetsWelcomeExperience basePath={basePath} />
      </main>
    );
  }

  return (
    <main>
      <section>
        <PageHeader
          title="Pets"
          description="Ficha de cada animal: dados, vacinas e histórico de atendimento."
          actions={
            <Button
              href={resolveTenantHref(basePath, "/pets/novo")}
            >
              Novo pet
            </Button>
          }
        />

        <PetsListView
          basePath={basePath}
          petsPath={resolveTenantHref(basePath, "/pets")}
          busca={busca}
          pets={pets.map((pet) => ({
            id: pet.id,
            nome: pet.nome,
            raca: pet.raca,
            porte: pet.porte,
            fotoUrl: pet.fotoUrl,
            temperamento: pet.temperamento,
            tutorNome: pet.cliente.nome,
            vacinaAtrasada: petTemVacinaAtrasada(pet.vacinas),
          }))}
        />
      </section>
    </main>
  );
}
