import { PetAvatar } from "@/components/tenant/pets/pet-avatar";
import { TemperamentoBadge } from "@/components/tenant/pets/temperamento-badge";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { labelPorte } from "@/lib/petshop";
import { resolveTenantHref } from "@/lib/tenant-href";
import Link from "next/link";

export type ClientePetResumo = {
  id: string;
  nome: string;
  raca: string | null;
  porte: string | null;
  fotoUrl: string | null;
  temperamento: string | null;
  vacinaAtrasada: boolean;
};

export function ClientePetsSection({
  basePath,
  clienteId,
  pets,
  compact = false,
}: {
  basePath: string;
  clienteId: string;
  pets: ClientePetResumo[];
  compact?: boolean;
}) {
  return (
    <section aria-label="Pets deste tutor" className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-muted">
          Pets deste tutor
        </h3>
        <Button
          href={resolveTenantHref(
            basePath,
            `/pets/novo?clienteId=${encodeURIComponent(clienteId)}`,
          )}
          variant="secondary"
          size="sm"
        >
          Adicionar pet
        </Button>
      </div>

      {pets.length === 0 ? (
        <p className="text-sm text-muted">Nenhum pet cadastrado para este tutor.</p>
      ) : (
        <ul className={compact ? "space-y-2" : "grid gap-3 sm:grid-cols-2"}>
          {pets.map((pet) => (
            <li key={pet.id}>
              <Link
                href={resolveTenantHref(basePath, `/pets/${pet.id}`)}
                className="flex items-center gap-3 rounded-2xl border border-border bg-background p-3 transition-colors hover:border-luz-servico/40"
              >
                <PetAvatar nome={pet.nome} fotoUrl={pet.fotoUrl} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-foreground">{pet.nome}</p>
                  <p className="truncate text-sm text-muted">
                    {pet.raca || "Raça não informada"}
                    {pet.porte ? ` · ${labelPorte(pet.porte)}` : ""}
                  </p>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    <TemperamentoBadge temperamento={pet.temperamento} />
                    {pet.vacinaAtrasada ? (
                      <Badge variant="error">Vacina atrasada</Badge>
                    ) : null}
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
