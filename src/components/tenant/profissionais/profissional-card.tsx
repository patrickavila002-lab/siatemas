"use client";

import type { ProfissionalItem } from "@/components/tenant/profissionais/types";
import { DIAS_SEMANA } from "@/lib/dia-semana";
import type { DiaSemana } from "@/generated/prisma/client";
import { cn } from "@/lib/cn";
import { formatarMoeda } from "@/lib/format";
import { AvatarIniciais } from "@/components/ui/avatar-iniciais";
import { RowMenu } from "@/components/ui/row-menu";

const DIA_DOT_LABELS: Record<DiaSemana, string> = {
  SEG: "S",
  TER: "T",
  QUA: "Q",
  QUI: "Q",
  SEX: "S",
  SAB: "S",
  DOM: "D",
};

type ProfissionalCardProps = {
  profissional: ProfissionalItem;
  editHref: string;
  onToggleStatus: () => void;
  onExcluir: () => void;
  togglePending?: boolean;
};

/** Linha da equipe: avatar, nome, comissão, dias e o menu de ações. */
export function ProfissionalCard({
  profissional,
  editHref,
  onToggleStatus,
  onExcluir,
  togglePending = false,
}: ProfissionalCardProps) {
  const diasAtivos = new Set(profissional.diasTrabalho);

  return (
    <li className={cn("flex items-center gap-4 px-5 py-3", !profissional.ativo && "opacity-70")}>
      <AvatarIniciais nome={profissional.nome} foto={profissional.foto} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-semibold text-foreground">
          {profissional.nome}
          {!profissional.ativo ? (
            <span className="ml-2 text-xs font-medium text-aco">Inativo</span>
          ) : null}
        </p>
        <p className="truncate text-sm text-aco">
          {profissional.especialidade}
          {profissional.percentualComissao != null
            ? ` · ${profissional.percentualComissao}% de comissão`
            : " · Sem comissão definida"}
        </p>
      </div>
      {profissional.comissaoMes !== undefined ? (
        <dl className="flex shrink-0 gap-4 text-right text-sm">
          <div>
            <dt className="text-xs text-aco">Comissão do mês</dt>
            <dd className="font-semibold tabular-nums text-foreground">
              {formatarMoeda(profissional.comissaoMes)}
            </dd>
          </div>
          <div className="hidden sm:block">
            <dt className="text-xs text-aco">Faturou</dt>
            <dd className="font-semibold tabular-nums text-foreground">
              {formatarMoeda(profissional.faturouMes ?? 0)}
            </dd>
          </div>
        </dl>
      ) : null}
      <div
        className="hidden items-center gap-1 md:flex"
        title="Dias de trabalho (seg a dom)"
        aria-label="Dias de trabalho da semana"
      >
        {DIAS_SEMANA.map((dia) => {
          const ativo = diasAtivos.has(dia);
          return (
            <span
              key={dia}
              className={cn(
                "flex size-6 items-center justify-center rounded-full text-[10px] font-semibold",
                ativo
                  ? "bg-[color-mix(in_srgb,var(--foreground)_10%,transparent)] text-foreground"
                  : "text-aco",
              )}
            >
              {DIA_DOT_LABELS[dia]}
            </span>
          );
        })}
      </div>
      <RowMenu
        itens={[
          { label: "Editar", href: editHref },
          {
            label: profissional.ativo ? "Desativar" : "Ativar",
            disabled: togglePending,
            onSelect: onToggleStatus,
          },
          { label: "Excluir", destrutivo: true, disabled: togglePending, onSelect: onExcluir },
        ]}
      />
    </li>
  );
}
