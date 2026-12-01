"use client";

import { PetAlertaInline } from "@/components/tenant/pets/pet-alerta-inline";
import { TemperamentoBadge } from "@/components/tenant/pets/temperamento-badge";
import { cn } from "@/lib/cn";
import {
  formatarTituloAtendimentoPet,
  petTemAlertaImportante,
} from "@/lib/petshop";
import type { PetResumoAgendamento } from "@/lib/petshop-agendamento";
import { useState } from "react";

type PetFichaAtendimentoProps = {
  pet: PetResumoAgendamento;
  tutorNome: string;
  compact?: boolean;
};

export function PetFichaAtendimento({
  pet,
  tutorNome,
  compact = false,
}: PetFichaAtendimentoProps) {
  const [open, setOpen] = useState(false);
  const alerta = petTemAlertaImportante(pet.alergias, pet.observacoes);

  return (
    <div className="min-w-0">
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          setOpen((value) => !value);
        }}
        className="w-full text-left"
      >
        <span className="flex flex-wrap items-center gap-2">
          <span
            className={cn(
              "font-semibold text-foreground",
              compact ? "text-sm" : "text-base",
            )}
          >
            {formatarTituloAtendimentoPet(pet.nome, pet.raca, tutorNome)}
          </span>
          <TemperamentoBadge temperamento={pet.temperamento} />
        </span>
      </button>

      {alerta ? (
        <PetAlertaInline
          alergias={pet.alergias}
          observacoes={pet.observacoes}
          className="mt-1"
        />
      ) : null}

      {open ? (
        <div
          className="mt-2 space-y-1 rounded-xl border border-concreto/10 bg-concreto/[0.03] p-3 text-sm text-aco"
          onClick={(event) => event.stopPropagation()}
        >
          {pet.alergias?.trim() ? (
            <p>
              <span className="font-medium text-foreground">Alergias: </span>
              {pet.alergias}
            </p>
          ) : (
            <p>Sem alergias registradas.</p>
          )}
          {pet.observacoes?.trim() ? (
            <p>
              <span className="font-medium text-foreground">Observações: </span>
              {pet.observacoes}
            </p>
          ) : null}
          <p>
            <span className="font-medium text-foreground">Última vacina: </span>
            {pet.ultimaVacinaNome
              ? `${pet.ultimaVacinaNome}${
                  pet.ultimaVacinaData ? ` · ${pet.ultimaVacinaData}` : ""
                }`
              : "Não informada"}
          </p>
        </div>
      ) : null}
    </div>
  );
}
