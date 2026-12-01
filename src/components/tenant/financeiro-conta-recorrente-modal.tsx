"use client";

import {
  criarContaRecorrente,
  editarContaRecorrente,
  type ContaRecorrenteItem,
  type FinanceiroActionState,
} from "@/actions/tenant/financeiro";
import { FinanceiroCategoriaSelect } from "@/components/tenant/financeiro-categoria-select";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { useRouter } from "next/navigation";
import { useActionState, useEffect } from "react";
import { toast } from "sonner";

const initialState: FinanceiroActionState = {
  success: false,
  message: "",
};

type FinanceiroContaRecorrenteModalProps = {
  tenantSlug: string;
  conta?: ContaRecorrenteItem;
  onClose: () => void;
  onSaved: () => void;
};

export function FinanceiroContaRecorrenteModal({
  tenantSlug,
  conta,
  onClose,
  onSaved,
}: FinanceiroContaRecorrenteModalProps) {
  const router = useRouter();
  const isEdit = Boolean(conta);
  const action = isEdit
    ? editarContaRecorrente.bind(null, tenantSlug)
    : criarContaRecorrente.bind(null, tenantSlug);
  const [state, formAction, isPending] = useActionState(action, initialState);

  useEffect(() => {
    if (!state.message) return;

    if (state.success) {
      toast.success(state.message);
      onSaved();
      router.refresh();
      onClose();
      return;
    }

    toast.error(state.message);
  }, [state, onClose, onSaved, router]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-border bg-surface p-6 shadow-card">
        <div className="mb-6 flex items-start justify-between gap-4">
          <h2 className="text-lg font-semibold text-foreground">
            {isEdit ? "Editar conta recorrente" : "Nova conta recorrente"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="text-sm text-muted transition-colors hover:text-foreground"
          >
            Fechar
          </button>
        </div>

        <form action={formAction} className="space-y-4">
          {isEdit && conta ? (
            <input type="hidden" name="id" value={conta.id} />
          ) : null}

          <FormField
            id="nome"
            name="nome"
            label="Nome"
            placeholder='Ex.: "Internet Vivo"'
            defaultValue={conta?.nome}
            error={state.fieldErrors?.nome?.[0]}
          />

          <FinanceiroCategoriaSelect
            id="categoria"
            name="categoria"
            label="Categoria"
            defaultValue={conta?.categoria ?? ""}
            error={state.fieldErrors?.categoria?.[0]}
          />

          <FormField
            id="valor"
            name="valor"
            type="number"
            label="Valor (R$)"
            placeholder="99.90"
            defaultValue={conta?.valor}
            error={state.fieldErrors?.valor?.[0]}
          />

          <FormField
            id="diaVencimento"
            name="diaVencimento"
            type="number"
            label="Dia do vencimento (1-31)"
            placeholder="15"
            defaultValue={conta?.diaVencimento?.toString()}
            error={state.fieldErrors?.diaVencimento?.[0]}
          />

          <FormField
            id="descricao"
            name="descricao"
            label="Descrição/observação (opcional)"
            placeholder="Anotações sobre a conta"
            defaultValue={conta?.descricao ?? ""}
            error={state.fieldErrors?.descricao?.[0]}
            required={false}
          />

          <label className="flex cursor-pointer items-center gap-3">
            <input type="hidden" name="ativo" value={conta?.ativo === false ? "false" : "true"} />
            <input
              type="checkbox"
              defaultChecked={conta?.ativo !== false}
              onChange={(e) => {
                const hidden = e.target
                  .closest("label")
                  ?.querySelector('input[type="hidden"]') as HTMLInputElement;
                if (hidden) hidden.value = e.target.checked ? "true" : "false";
              }}
              className="h-4 w-4 rounded border-concreto/20 accent-luz-servico"
            />
            <span className="text-sm text-foreground">Ativo</span>
          </label>

          <div className="flex gap-3 pt-2">
            <Button type="submit" disabled={isPending}>
              {isPending ? "Salvando..." : isEdit ? "Salvar alterações" : "Criar conta"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
