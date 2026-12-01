"use client";

import { Badge } from "@/components/ui/badge";
import { formatarDuracao, formatarMoeda } from "@/lib/format";
import { ServicoIconVisual } from "@/lib/servico-icons";
import { cn } from "@/lib/cn";

type ServicoCardPreviewProps = {
  nome: string;
  descricao?: string;
  categoria?: string;
  iconeSlug?: string | null;
  imagemUrl?: string | null;
  duracaoMinutos: number;
  preco: number;
  className?: string;
};

export function ServicoCardPreview({
  nome,
  descricao,
  categoria,
  iconeSlug,
  imagemUrl,
  duracaoMinutos,
  preco,
  className,
}: ServicoCardPreviewProps) {
  const nomeExibicao = nome.trim() || "Nome do serviço";

  return (
    <article
      className={cn(
        "overflow-hidden rounded-2xl border border-border bg-surface p-5 shadow-card",
        className,
      )}
    >
      <div className="flex min-w-0 items-start gap-4">
        <ServicoIconVisual
          iconeSlug={iconeSlug}
          imagemUrl={imagemUrl}
          nome={nomeExibicao}
          size="lg"
          className="shrink-0"
        />
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <h3 className="servico-text-wrap text-lg font-semibold text-foreground">
              {nomeExibicao}
            </h3>
            {categoria ? (
              <Badge variant="accent" className="servico-text-wrap max-w-full text-sm">
                {categoria}
              </Badge>
            ) : null}
          </div>
          {descricao ? (
            <p className="servico-text-wrap mt-2 text-base leading-relaxed text-muted">
              {descricao}
            </p>
          ) : (
            <p className="mt-2 text-base italic text-aco/60">
              Descrição do serviço aparecerá aqui
            </p>
          )}
          <div className="mt-4 flex min-w-0 items-center justify-between gap-3">
            <span className="servico-text-wrap min-w-0 text-base text-muted">
              {duracaoMinutos > 0
                ? formatarDuracao(duracaoMinutos)
                : "— min"}
            </span>
            <span className="shrink-0 text-lg font-semibold tabular-nums text-foreground">
              {preco > 0 ? formatarMoeda(preco) : "R$ 0,00"}
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}
