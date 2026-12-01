"use client";

import {
  listarAnamnesesCliente,
  listarTemplatesAnamnese,
} from "@/actions/tenant/anamnese";
import { AnamneseFormulario } from "@/components/tenant/anamnese/anamnese-formulario";
import { AnamnesePerguntaCampo } from "@/components/tenant/anamnese/anamnese-pergunta-campo";
import { Button } from "@/components/ui/button";
import { PremiumEmptyState } from "@/components/ui/premium-table";
import {
  agruparPerguntasPorCategoria,
  labelCategoriaAnamnese,
  type PerguntaAnamnese,
  type RespostasAnamneseMap,
} from "@/lib/anamnese-tipos";
import { formatarDataHora } from "@/lib/format";
import { useCallback, useEffect, useState } from "react";

type HistoricoItem = {
  id: string;
  templateNome: string;
  observacoes: string | null;
  preenchidoEm: string;
  perguntas: PerguntaAnamnese[];
  respostas: RespostasAnamneseMap;
};

export function ClienteAnamneseTab({
  tenantSlug,
  clienteId,
}: {
  tenantSlug: string;
  clienteId: string;
}) {
  const [historico, setHistorico] = useState<HistoricoItem[]>([]);
  const [templates, setTemplates] = useState<
    Array<{ id: string; nome: string; perguntas: PerguntaAnamnese[] }>
  >([]);
  const [modo, setModo] = useState<"lista" | "nova" | "ver">("lista");
  const [selecionada, setSelecionada] = useState<HistoricoItem | null>(null);
  const [carregando, setCarregando] = useState(true);

  const carregar = useCallback(async () => {
    setCarregando(true);
    const [respostas, todosTemplates] = await Promise.all([
      listarAnamnesesCliente(tenantSlug, clienteId),
      listarTemplatesAnamnese(tenantSlug),
    ]);
    setHistorico(respostas);
    setTemplates(
      todosTemplates
        .filter((item) => item.ativo)
        .map((item) => ({
          id: item.id,
          nome: item.nome,
          perguntas: item.perguntas,
        })),
    );
    setCarregando(false);
  }, [clienteId, tenantSlug]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  if (carregando) {
    return <p className="text-sm text-muted">Carregando anamneses…</p>;
  }

  if (modo === "nova") {
    return (
      <AnamneseFormulario
        tenantSlug={tenantSlug}
        clienteId={clienteId}
        templates={templates}
        onCancel={() => setModo("lista")}
        onSaved={async () => {
          setModo("lista");
          await carregar();
        }}
      />
    );
  }

  if (modo === "ver" && selecionada) {
    const grupos = agruparPerguntasPorCategoria(selecionada.perguntas);
    return (
      <div className="space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-semibold">{selecionada.templateNome}</p>
            <p className="text-sm text-muted">
              {formatarDataHora(selecionada.preenchidoEm)}
            </p>
          </div>
          <Button type="button" variant="secondary" size="sm" onClick={() => setModo("lista")}>
            Voltar
          </Button>
        </div>
        {grupos.map((grupo) => (
          <section key={grupo.categoria} className="space-y-3">
            <h4 className="text-sm font-semibold uppercase tracking-wide text-muted">
              {labelCategoriaAnamnese(grupo.categoria)}
            </h4>
            {grupo.perguntas.map((pergunta) => (
              <AnamnesePerguntaCampo
                key={pergunta.id}
                pergunta={pergunta}
                valor={selecionada.respostas[pergunta.id]}
                somenteLeitura
              />
            ))}
          </section>
        ))}
        {selecionada.observacoes ? (
          <p className="text-sm text-muted">
            Observações: {selecionada.observacoes}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-muted">
          Anamnese
        </h3>
        <Button type="button" size="sm" onClick={() => setModo("nova")}>
          Nova anamnese
        </Button>
      </div>

      {historico.length === 0 ? (
        <PremiumEmptyState>
          <p className="font-medium">Nenhuma anamnese preenchida ainda</p>
          <p className="mt-1 text-sm text-aco">
            Preencha a ficha de saúde desta cliente antes do próximo
            atendimento.
          </p>
        </PremiumEmptyState>
      ) : (
        <ul className="space-y-2">
          {historico.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => {
                  setSelecionada(item);
                  setModo("ver");
                }}
                className="w-full rounded-2xl border border-border bg-background px-4 py-3 text-left transition-colors hover:border-luz-servico/40"
              >
                <p className="font-semibold">{item.templateNome}</p>
                <p className="text-sm text-muted">
                  {formatarDataHora(item.preenchidoEm)}
                </p>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
