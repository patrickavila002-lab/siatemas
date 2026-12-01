"use client";

import { plural } from "@/lib/plural";
import {
  alterarStatusTemplateAnamnese,
  salvarTemplateAnamnese,
} from "@/actions/tenant/anamnese";
import { AnamnesePerguntasEditor } from "@/components/tenant/anamnese/anamnese-perguntas-editor";
import { Button } from "@/components/ui/button";
import { PANEL_INPUT_CLASS } from "@/components/ui/panel-input";
import type { PerguntaAnamnese } from "@/lib/anamnese-tipos";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

type TemplateItem = {
  id: string;
  nome: string;
  ativo: boolean;
  perguntas: PerguntaAnamnese[];
};

export function ConfiguracoesAnamneseForm({
  tenantSlug,
  templates,
}: {
  tenantSlug: string;
  templates: TemplateItem[];
}) {
  const router = useRouter();
  const [editando, setEditando] = useState<TemplateItem | "novo" | null>(null);
  const [nome, setNome] = useState("");
  const [perguntas, setPerguntas] = useState<PerguntaAnamnese[]>([]);
  const [pending, startTransition] = useTransition();

  function abrir(template: TemplateItem | "novo") {
    if (template === "novo") {
      setEditando("novo");
      setNome("");
      setPerguntas([]);
      return;
    }
    setEditando(template);
    setNome(template.nome);
    setPerguntas(template.perguntas);
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6 py-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-foreground">
            Anamnese
          </h2>
          <p className="mt-1 text-base text-muted">
            Templates da ficha de avaliação. O histórico já preenchido não é
            alterado.
          </p>
        </div>
        <Button type="button" size="sm" onClick={() => abrir("novo")}>
          Novo template
        </Button>
      </div>

      {editando ? (
        <div className="space-y-4 rounded-2xl border border-border p-4">
          <input
            value={nome}
            onChange={(event) => setNome(event.target.value)}
            placeholder="Nome do template"
            className={PANEL_INPUT_CLASS}
          />
          <AnamnesePerguntasEditor perguntas={perguntas} onChange={setPerguntas} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" size="sm" onClick={() => setEditando(null)}>
              Cancelar
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={pending}
              onClick={() => {
                startTransition(async () => {
                  const result = await salvarTemplateAnamnese(tenantSlug, {
                    id: editando === "novo" ? undefined : editando.id,
                    nome,
                    perguntas,
                  });
                  if (!result.success) {
                    toast.error(result.message);
                    return;
                  }
                  toast.success(result.message);
                  setEditando(null);
                  router.refresh();
                });
              }}
            >
              Salvar
            </Button>
          </div>
        </div>
      ) : null}

      {templates.length === 0 && !editando ? (
        <p className="rounded-2xl border border-dashed border-border bg-surface px-4 py-8 text-center text-sm text-muted">
          Nenhum template ainda. Crie o primeiro para usar na ficha das clientes.
        </p>
      ) : null}

      <ul className="space-y-3">
        {templates.map((template) => (
          <li
            key={template.id}
            className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-surface px-4 py-3"
          >
            <div>
              <p className="font-medium">{template.nome}</p>
              <p className="text-sm text-muted">
                {template.perguntas.length}{" "}
                {plural(template.perguntas.length, "pergunta", "perguntas")}
                {template.ativo ? "" : " · desativado"}
              </p>
            </div>
            <div className="flex gap-2">
              <Button type="button" variant="secondary" size="sm" onClick={() => abrir(template)}>
                Editar
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={pending}
                onClick={() => {
                  startTransition(async () => {
                    const result = await alterarStatusTemplateAnamnese(
                      tenantSlug,
                      template.id,
                      !template.ativo,
                    );
                    if (!result.success) {
                      toast.error(result.message);
                      return;
                    }
                    toast.success(result.message);
                    router.refresh();
                  });
                }}
              >
                {template.ativo ? "Desativar" : "Reativar"}
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
