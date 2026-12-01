"use client";

import { pularMissao } from "@/actions/tenant/modulos";
import type { Missao, MissaoAcao } from "@/lib/missao-dashboard";
import { X } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";

/**
 * Uma missão por vez no card principal do dashboard. Nunca bloqueia nada:
 * o × esconde essa missão e a próxima aparece no próximo carregamento.
 */
export function MissaoCard({
  tenantSlug,
  missao,
  ocupado = false,
  onAcao,
}: {
  tenantSlug: string;
  missao: Missao;
  ocupado?: boolean;
  onAcao: (acao: MissaoAcao) => void;
}) {
  const [oculta, setOculta] = useState(false);
  const [pulando, start] = useTransition();

  if (oculta) return null;

  function pular() {
    setOculta(true);
    start(async () => {
      const r = await pularMissao(tenantSlug, missao.id);
      if (!r.success) {
        setOculta(false);
        toast.error(r.message);
      }
    });
  }

  return (
    <div
      role="region"
      aria-label="Próximo passo sugerido"
      className="relative mt-5 flex flex-col gap-3 rounded-xl border border-border bg-surface p-4 pr-10 sm:min-h-20 sm:flex-row sm:items-center sm:gap-4 sm:py-3"
    >
      <div className="flex min-w-0 items-center gap-3 sm:flex-1 sm:gap-4">
        <span className="shrink-0 text-[32px] leading-none sm:text-[40px]" aria-hidden>
          {missao.icone}
        </span>
        <p className="min-w-0 flex-1 text-base font-bold leading-snug text-foreground sm:text-lg">
          {missao.texto}
        </p>
      </div>
      {missao.acao ? (
        <button
          type="button"
          disabled={ocupado || pulando}
          onClick={() => onAcao(missao.acao!.tipo)}
          className="h-11 w-full shrink-0 rounded-xl border border-border bg-surface px-4 text-sm font-semibold text-foreground transition-colors duration-150 hover:bg-[color-mix(in_srgb,var(--foreground)_5%,var(--surface))] disabled:opacity-60 sm:h-10 sm:w-auto"
        >
          {missao.acao.rotulo}
        </button>
      ) : null}
      <button
        type="button"
        onClick={pular}
        disabled={pulando}
        aria-label="Pular esta sugestão"
        title="Pular"
        className="absolute right-2 top-2 rounded-md p-1 text-aco transition hover:bg-concreto/5 hover:text-foreground"
      >
        <X className="size-4" aria-hidden />
      </button>
    </div>
  );
}
