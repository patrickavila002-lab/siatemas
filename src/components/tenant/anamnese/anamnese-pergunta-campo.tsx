"use client";

import { PANEL_INPUT_CLASS, PANEL_TEXTAREA_CLASS } from "@/components/ui/panel-input";
import { cn } from "@/lib/cn";
import type { PerguntaAnamnese, RespostaAnamnese } from "@/lib/anamnese-tipos";

type AnamnesePerguntaCampoProps = {
  pergunta: PerguntaAnamnese;
  valor?: RespostaAnamnese;
  onChange?: (valor: RespostaAnamnese) => void;
  somenteLeitura?: boolean;
};

function SimNaoBotoes({
  value,
  disabled,
  onChange,
}: {
  value?: boolean | null;
  disabled?: boolean;
  onChange?: (value: boolean) => void;
}) {
  return (
    <div className="flex gap-2">
      {[
        { label: "Sim", valor: true },
        { label: "Não", valor: false },
      ].map((opcao) => (
        <button
          key={String(opcao.valor)}
          type="button"
          disabled={disabled}
          onClick={() => onChange?.(opcao.valor)}
          className={cn(
            "rounded-xl border px-4 py-2 text-sm font-medium transition-colors",
            value === opcao.valor
              ? "border-accent bg-accent/10 text-accent"
              : "border-border text-muted hover:border-accent/40",
          )}
        >
          {opcao.label}
        </button>
      ))}
    </div>
  );
}

export function AnamnesePerguntaCampo({
  pergunta,
  valor,
  onChange,
  somenteLeitura = false,
}: AnamnesePerguntaCampoProps) {
  const atual = valor ?? { valor: null };

  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium text-foreground">
        {pergunta.texto}
        {pergunta.obrigatoria ? (
          <span className="ml-1 text-error" aria-hidden>
            *
          </span>
        ) : null}
      </legend>

      {pergunta.tipo === "SIM_NAO" || pergunta.tipo === "SIM_NAO_DETALHE" ? (
        <>
          <SimNaoBotoes
            value={typeof atual.valor === "boolean" ? atual.valor : null}
            disabled={somenteLeitura}
            onChange={(proximo) =>
              onChange?.({
                valor: proximo,
                detalhe: proximo ? atual.detalhe : "",
              })
            }
          />
          {pergunta.tipo === "SIM_NAO_DETALHE" && atual.valor === true ? (
            <input
              value={atual.detalhe ?? ""}
              readOnly={somenteLeitura}
              placeholder={pergunta.placeholderDetalhe ?? "Quais?"}
              onChange={(event) =>
                onChange?.({ valor: true, detalhe: event.target.value })
              }
              className={PANEL_INPUT_CLASS}
            />
          ) : null}
        </>
      ) : null}

      {pergunta.tipo === "TEXTO_CURTO" ? (
        <input
          value={typeof atual.valor === "string" ? atual.valor : ""}
          readOnly={somenteLeitura}
          onChange={(event) => onChange?.({ valor: event.target.value })}
          className={PANEL_INPUT_CLASS}
        />
      ) : null}

      {pergunta.tipo === "TEXTO_LONGO" ? (
        <textarea
          value={typeof atual.valor === "string" ? atual.valor : ""}
          readOnly={somenteLeitura}
          rows={3}
          onChange={(event) => onChange?.({ valor: event.target.value })}
          className={PANEL_TEXTAREA_CLASS}
        />
      ) : null}

      {pergunta.tipo === "SELECAO_UNICA" ? (
        <div className="space-y-2">
          {(pergunta.opcoes ?? []).map((opcao) => (
            <label key={opcao} className="flex items-center gap-2 text-sm">
              <input
                type="radio"
                name={pergunta.id}
                value={opcao}
                checked={atual.valor === opcao}
                disabled={somenteLeitura}
                onChange={() => onChange?.({ valor: opcao })}
              />
              {opcao}
            </label>
          ))}
        </div>
      ) : null}

      {pergunta.tipo === "SELECAO_MULTIPLA" ? (
        <div className="space-y-2">
          {(pergunta.opcoes ?? []).map((opcao) => {
            const selecionadas = Array.isArray(atual.valor) ? atual.valor : [];
            const marcado = selecionadas.includes(opcao);
            return (
              <label key={opcao} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={marcado}
                  disabled={somenteLeitura}
                  onChange={() => {
                    const proximo = marcado
                      ? selecionadas.filter((item) => item !== opcao)
                      : [...selecionadas, opcao];
                    onChange?.({ valor: proximo });
                  }}
                />
                {opcao}
              </label>
            );
          })}
        </div>
      ) : null}
    </fieldset>
  );
}
