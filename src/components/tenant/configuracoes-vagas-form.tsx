"use client";

import { salvarVagas } from "@/actions/tenant/hospedagem";
import { Button } from "@/components/ui/button";
import { PANEL_INPUT_CLASS } from "@/components/ui/panel-input";
import { cn } from "@/lib/cn";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

/** Hotel e creche: quantos pets cabem por noite e por dia. */
export function ConfiguracoesVagasForm({
  tenantSlug,
  vagasHospedagem,
  vagasCreche,
}: {
  tenantSlug: string;
  vagasHospedagem: number;
  vagasCreche: number;
}) {
  const router = useRouter();
  const [hotel, setHotel] = useState(String(vagasHospedagem));
  const [creche, setCreche] = useState(String(vagasCreche));
  const [salvando, start] = useTransition();

  function salvar() {
    start(async () => {
      const r = await salvarVagas(tenantSlug, { vagasHospedagem: hotel, vagasCreche: creche });
      if (r.success) {
        toast.success(r.message);
        router.refresh();
      } else toast.error(r.message);
    });
  }

  return (
    <section className="mb-8 rounded-2xl border border-concreto/10 p-5">
      <h3 className="text-base font-semibold text-foreground">Vagas do hotel e da creche</h3>
      <p className="mt-1 text-sm text-aco">
        O site bloqueia o dia quando as vagas acabam. Cada pet ocupa uma vaga.
      </p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium text-foreground">
          Pets por noite no hotel
          <input
            type="number"
            min={0}
            max={500}
            value={hotel}
            onChange={(e) => setHotel(e.target.value)}
            className={cn(PANEL_INPUT_CLASS, "mt-1.5")}
          />
        </label>
        <label className="block text-sm font-medium text-foreground">
          Pets por dia na creche
          <input
            type="number"
            min={0}
            max={500}
            value={creche}
            onChange={(e) => setCreche(e.target.value)}
            className={cn(PANEL_INPUT_CLASS, "mt-1.5")}
          />
        </label>
      </div>
      <Button type="button" className="mt-4" disabled={salvando} onClick={salvar}>
        {salvando ? "Salvando..." : "Salvar vagas"}
      </Button>
    </section>
  );
}
