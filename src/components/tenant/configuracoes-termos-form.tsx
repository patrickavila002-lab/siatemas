"use client";

import {
  alterarStatusTemplateTermo,
  salvarTemplateTermo,
} from "@/actions/tenant/termos";
import { Button } from "@/components/ui/button";
import { PANEL_INPUT_CLASS, PANEL_TEXTAREA_CLASS } from "@/components/ui/panel-input";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

type TemplateItem = {
  id: string;
  titulo: string;
  conteudo: string;
  ativo: boolean;
};

export function ConfiguracoesTermosForm({
  tenantSlug,
  templates,
}: {
  tenantSlug: string;
  templates: TemplateItem[];
}) {
  const router = useRouter();
  const [editando, setEditando] = useState<TemplateItem | "novo" | null>(null);
  const [titulo, setTitulo] = useState("");
  const [conteudo, setConteudo] = useState("");
  const [pending, startTransition] = useTransition();

  function abrir(template: TemplateItem | "novo") {
    if (template === "novo") {
      setEditando("novo");
      setTitulo("");
      setConteudo("");
      return;
    }
    setEditando(template);
    setTitulo(template.titulo);
    setConteudo(template.conteudo);
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6 py-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-foreground">Termos</h2>
          <p className="mt-1 text-base text-muted">
            Textos de consentimento. Use [NOME DO CLIENTE] para preencher o nome
            automaticamente.
          </p>
        </div>
        <Button type="button" size="sm" onClick={() => abrir("novo")}>
          Novo termo
        </Button>
      </div>

      {editando ? (
        <div className="space-y-3 rounded-2xl border border-border p-4">
          <input
            value={titulo}
            onChange={(event) => setTitulo(event.target.value)}
            placeholder="Título"
            className={PANEL_INPUT_CLASS}
          />
          <textarea
            value={conteudo}
            onChange={(event) => setConteudo(event.target.value)}
            rows={12}
            className={PANEL_TEXTAREA_CLASS}
          />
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
                  const result = await salvarTemplateTermo(tenantSlug, {
                    id: editando === "novo" ? undefined : editando.id,
                    titulo,
                    conteudo,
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
          Nenhum termo ainda. Crie o primeiro para as clientes assinarem no atendimento.
        </p>
      ) : null}

      <ul className="space-y-3">
        {templates.map((template) => (
          <li
            key={template.id}
            className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-surface px-4 py-3"
          >
            <div>
              <p className="font-medium">{template.titulo}</p>
              <p className="text-sm text-muted">
                {template.ativo ? "Ativo" : "Desativado"}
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
                    const result = await alterarStatusTemplateTermo(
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
