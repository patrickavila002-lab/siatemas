"use client";

import { EmptyState } from "@/components/ui/empty-state";
import { Panel } from "@/components/ui/panel";
import { cn } from "@/lib/cn";
import { PawPrint } from "lucide-react";

import { PetAvatar } from "@/components/tenant/pets/pet-avatar";
import { TemperamentoBadge } from "@/components/tenant/pets/temperamento-badge";
import { Badge } from "@/components/ui/badge";
import { PANEL_INPUT_CLASS } from "@/components/ui/panel-input";
import { PremiumCard } from "@/components/ui/premium-card";
import { labelPorte } from "@/lib/petshop";
import { resolveTenantHref } from "@/lib/tenant-href";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

export type PetListItem = {
  id: string;
  nome: string;
  raca: string | null;
  porte: string | null;
  fotoUrl: string | null;
  temperamento: string | null;
  tutorNome: string;
  vacinaAtrasada: boolean;
};

export function PetsListView({
  basePath,
  petsPath,
  busca,
  pets,
}: {
  basePath: string;
  petsPath: string;
  busca: string;
  pets: PetListItem[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [buscaLocal, setBuscaLocal] = useState(busca);

  useEffect(() => {
    setBuscaLocal(busca);
  }, [busca]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (buscaLocal.trim() === busca.trim()) return;
      const params = new URLSearchParams();
      const q = buscaLocal.trim();
      if (q) params.set("q", q);
      const href = params.size > 0 ? `${petsPath}?${params.toString()}` : petsPath;
      startTransition(() => router.push(href));
    }, 300);
    return () => window.clearTimeout(timer);
  }, [busca, buscaLocal, petsPath, router]);

  return (
    <Panel padded={false}>
      <div className="border-b border-border px-5 py-4">
        <label htmlFor="buscaPet" className="sr-only">
          Buscar pet
        </label>
        <input
          id="buscaPet"
          type="search"
          value={buscaLocal}
          onChange={(event) => setBuscaLocal(event.target.value)}
          placeholder="Nome do pet ou do tutor..."
          className={cn(PANEL_INPUT_CLASS, "max-w-sm")}
        />
      </div>

      {pending ? (
        <p className="px-5 py-10 text-center text-sm text-aco">Carregando pets...</p>
      ) : pets.length === 0 ? (
        <EmptyState
          nicho="PETSHOP"
          icone={<PawPrint />}
          titulo="Nenhum pet encontrado"
          texto="Cadastre o pet ou ajuste a busca."
        />
      ) : (
        <div className="premium-card-grid">
          {pets.map((pet) => (
            <PremiumCard
              key={pet.id}
              context="clientes"
              padding="sm"
              interactive
              hoverable
              onClick={() =>
                router.push(resolveTenantHref(basePath, `/pets/${pet.id}`))
              }
            >
              <div className="flex items-start gap-3">
                <PetAvatar nome={pet.nome} fotoUrl={pet.fotoUrl} size="md" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-foreground">{pet.nome}</p>
                  <p className="mt-0.5 truncate text-sm text-muted">
                    {pet.raca || "Raça não informada"}
                    {pet.porte ? ` · ${labelPorte(pet.porte)}` : ""}
                  </p>
                  <p className="mt-1 truncate text-sm text-muted">
                    Tutor: {pet.tutorNome}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <TemperamentoBadge temperamento={pet.temperamento} />
                    {pet.vacinaAtrasada ? (
                      <Badge variant="error">Vacina atrasada</Badge>
                    ) : null}
                  </div>
                </div>
              </div>
            </PremiumCard>
          ))}
        </div>
      )}
    </Panel>
  );
}
