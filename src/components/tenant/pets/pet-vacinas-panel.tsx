"use client";

import {
  adicionarVacina,
  removerVacina,
  type PetActionState,
} from "@/actions/tenant/pets";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  PANEL_INPUT_CLASS,
  PANEL_TEXTAREA_CLASS,
} from "@/components/ui/panel-input";
import { formatarData } from "@/lib/format";
import { VACINAS_COMUNS, isVacinaAtrasada, toDateInputValue } from "@/lib/petshop";
import { useActionState, useEffect, useState } from "react";
import { toast } from "sonner";

const initialState: PetActionState = { success: false, message: "" };

export type PetVacinaItem = {
  id: string;
  nome: string;
  dataAplicacao: Date | string;
  proximaDose: Date | string | null;
  veterinario: string | null;
  observacoes: string | null;
};

export function PetVacinasPanel({
  tenantSlug,
  petId,
  vacinas,
}: {
  tenantSlug: string;
  petId: string;
  vacinas: PetVacinaItem[];
}) {
  const [open, setOpen] = useState(false);
  const [nome, setNome] = useState("");
  const action = adicionarVacina.bind(null, tenantSlug, petId);
  const [state, formAction, pending] = useActionState(action, initialState);

  useEffect(() => {
    if (!state.message) return;
    if (state.success) {
      toast.success(state.message);
      setOpen(false);
      setNome("");
      return;
    }
    toast.error(state.message);
  }, [state]);

  async function handleRemover(id: string) {
    if (!confirm("Remover esta vacina?")) return;
    const result = await removerVacina(tenantSlug, id);
    if (result.success) {
      toast.success(result.message);
      return;
    }
    toast.error(result.message);
  }

  const atrasadas = vacinas.filter((vacina) => isVacinaAtrasada(vacina.proximaDose));

  return (
    <section className="rounded-xl border border-border bg-surface p-5">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Vacinas</h2>
          <p className="mt-1 text-base text-muted">
            Controle as doses e o vencimento da próxima.
          </p>
        </div>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => setOpen((value) => !value)}
        >
          {open ? "Fechar" : "Adicionar vacina"}
        </Button>
      </div>

      {atrasadas.length > 0 ? (
        <div className="mb-5 rounded-xl border border-error/30 bg-error/8 px-4 py-3 text-sm text-error">
          {atrasadas.length === 1
            ? "Há 1 vacina atrasada."
            : `Há ${atrasadas.length} vacinas atrasadas.`}
        </div>
      ) : null}

      {open ? (
        <form action={formAction} className="mb-6 space-y-4 rounded-xl border border-border p-4">
          <div>
            <p className="mb-2 text-sm font-medium text-foreground">Sugestões</p>
            <div className="flex flex-wrap gap-2">
              {VACINAS_COMUNS.map((vacina) => (
                <button
                  key={vacina}
                  type="button"
                  onClick={() => setNome(vacina)}
                  className="rounded-full bg-surface px-3 py-1 text-sm ring-1 ring-border hover:bg-luz-servico/10"
                >
                  {vacina}
                </button>
              ))}
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="nomeVacina" className="mb-2 block text-sm font-medium text-foreground">
                Vacina
              </label>
              <input
                id="nomeVacina"
                name="nome"
                required
                value={nome}
                onChange={(event) => setNome(event.target.value)}
                className={PANEL_INPUT_CLASS}
                placeholder="Nome da vacina"
              />
            </div>
            <div>
              <label htmlFor="dataAplicacao" className="mb-2 block text-sm font-medium text-foreground">
                Data de aplicação
              </label>
              <input
                id="dataAplicacao"
                name="dataAplicacao"
                type="date"
                required
                defaultValue={toDateInputValue(new Date())}
                className={PANEL_INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor="proximaDose" className="mb-2 block text-sm font-medium text-foreground">
                Próxima dose
              </label>
              <input
                id="proximaDose"
                name="proximaDose"
                type="date"
                className={PANEL_INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor="veterinario" className="mb-2 block text-sm font-medium text-foreground">
                Veterinário
              </label>
              <input
                id="veterinario"
                name="veterinario"
                className={PANEL_INPUT_CLASS}
                placeholder="Opcional"
              />
            </div>
            <div>
              <label htmlFor="observacoesVacina" className="mb-2 block text-sm font-medium text-foreground">
                Observações
              </label>
              <textarea
                id="observacoesVacina"
                name="observacoes"
                rows={2}
                className={PANEL_TEXTAREA_CLASS}
              />
            </div>
          </div>
          <Button type="submit" disabled={pending}>
            {pending ? "Salvando..." : "Registrar vacina"}
          </Button>
        </form>
      ) : null}

      {vacinas.length === 0 ? (
        <p className="text-sm text-muted">Nenhuma vacina registrada ainda.</p>
      ) : (
        <ul className="space-y-3">
          {vacinas.map((vacina) => {
            const atrasada = isVacinaAtrasada(vacina.proximaDose);
            return (
              <li
                key={vacina.id}
                className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-border p-4"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-foreground">{vacina.nome}</p>
                    {atrasada ? <Badge variant="error">Atrasada</Badge> : null}
                  </div>
                  <p className="mt-1 text-sm text-muted">
                    Aplicada em {formatarData(vacina.dataAplicacao)}
                    {vacina.proximaDose
                      ? ` · Próxima: ${formatarData(vacina.proximaDose)}`
                      : ""}
                  </p>
                  {vacina.veterinario ? (
                    <p className="text-sm text-muted">Vet.: {vacina.veterinario}</p>
                  ) : null}
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => void handleRemover(vacina.id)}
                >
                  Remover
                </Button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
