"use client";

import { cn } from "@/lib/cn";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Panel, PanelRows } from "@/components/ui/panel";
import { RowMenu } from "@/components/ui/row-menu";
import { Star } from "lucide-react";

import {
  alternarVisibilidadeAvaliacao,
  excluirAvaliacao,
  type AvaliacaoItem,
} from "@/actions/tenant/avaliacoes";
import { AvaliacaoRespostaModal } from "@/components/tenant/avaliacao-resposta-modal";
import { BalancaNotasChefe } from "@/components/chefes/balanca-notas";
import { ProvedorChefes } from "@/components/chefes/chefe-ui";
import type { BalancaNotas } from "@/lib/chefes/painel/pauta-avaliacoes";
import type { AcessoChefes } from "@/lib/chefes/painel/tipos";
import { ClienteAvatar } from "@/components/tenant/cliente-avatar";
import { Badge } from "@/components/ui/badge";
import { PremiumPagination } from "@/components/ui/premium-pagination";
import { StarRating } from "@/components/ui/star-rating";
import { buildAvaliacoesListagemUrl } from "@/lib/avaliacoes-listagem-shared";
import { formatarData } from "@/lib/format";
import { resolveTenantHref } from "@/lib/tenant-href";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

const ORIGEM_LABELS: Record<AvaliacaoItem["origem"], string> = {
  APP: "App",
  MANUAL: "Manual",
};

type AvaliacoesTableProps = {
  tenantSlug: string;
  basePath: string;
  avaliacoesPath: string;
  avaliacoes: AvaliacaoItem[];
  page: number;
  totalPages: number;
  totalItems: number;
  responderId?: string;
  acessoChefes: AcessoChefes;
  balanca: BalancaNotas | null;
};

export function AvaliacoesTable({
  tenantSlug,
  basePath,
  avaliacoesPath,
  avaliacoes,
  page,
  totalPages,
  totalItems,
  responderId,
  acessoChefes,
  balanca,
}: AvaliacoesTableProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [respostaAvaliacao, setRespostaAvaliacao] =
    useState<AvaliacaoItem | null>(null);

  // ?responder=ID abre a resposta daquela avaliação uma vez.
  const [responderAberto, setResponderAberto] = useState<string | null>(null);
  if (responderId && responderId !== responderAberto) {
    const alvo = avaliacoes.find((a) => a.id === responderId);
    if (alvo) {
      setResponderAberto(responderId);
      setRespostaAvaliacao(alvo);
    }
  }

  function navigate(nextPage: number) {
    const href = buildAvaliacoesListagemUrl(avaliacoesPath, { page: nextPage });
    startTransition(() => {
      router.push(href);
    });
  }

  function handleToggleVisibilidade(avaliacaoId: string) {
    startTransition(async () => {
      const result = await alternarVisibilidadeAvaliacao(
        tenantSlug,
        avaliacaoId,
      );

      if (result.success) {
        toast.success(result.message);
        router.refresh();
        return;
      }

      toast.error(result.message);
    });
  }

  function handleExcluir(avaliacaoId: string) {
    if (!confirm("Excluir esta avaliação permanentemente?")) {
      return;
    }

    startTransition(async () => {
      const result = await excluirAvaliacao(tenantSlug, avaliacaoId);

      if (result.success) {
        toast.success(result.message);
        router.refresh();
        return;
      }

      toast.error(result.message);
    });
  }

  function renderStatusResposta(avaliacao: AvaliacaoItem) {
    if (avaliacao.resposta?.trim()) {
      return (
        <Badge variant="confirmado">Respondida</Badge>
      );
    }

    if (avaliacao.visivel) {
      return (
        <Badge variant="warning">Aguardando resposta</Badge>
      );
    }

    return (
      <Badge variant="neutral">Sem resposta</Badge>
    );
  }

  function renderAcoes(avaliacao: AvaliacaoItem) {
    return (
      <RowMenu
        itens={[
          {
            label: avaliacao.visivel ? "Ocultar do site" : "Mostrar no site",
            disabled: isPending,
            onSelect: () => handleToggleVisibilidade(avaliacao.id),
          },
          {
            label: "Excluir",
            destrutivo: true,
            disabled: isPending,
            onSelect: () => handleExcluir(avaliacao.id),
          },
        ]}
      />
    );
  }

  function renderAvaliacaoCard(avaliacao: AvaliacaoItem) {
    const isDestaque = responderId === avaliacao.id;

    return (
      <li
        key={avaliacao.id}
        className={cn(
          "px-5 py-4",
          isDestaque && "bg-[color-mix(in_srgb,var(--foreground)_4%,transparent)]",
        )}
      >
        <div className="flex items-start gap-3">
          <ClienteAvatar nome={avaliacao.autorNome} size="md" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-semibold text-foreground">
                  {avaliacao.autorNome}
                </p>
                {avaliacao.clienteNome ? (
                  <p className="mt-0.5 text-sm text-muted">
                    Cliente: {avaliacao.clienteNome}
                  </p>
                ) : null}
              </div>
              <div className="flex items-center gap-1">
                <StarRating nota={avaliacao.nota} size="md" />
                <button
                  type="button"
                  onClick={() => setRespostaAvaliacao(avaliacao)}
                  className="ml-2 rounded-lg border border-concreto/15 px-2.5 py-1 text-sm font-semibold text-foreground hover:border-concreto/30"
                >
                  {avaliacao.resposta?.trim() ? "Editar resposta" : "Responder"}
                </button>
                {renderAcoes(avaliacao)}
              </div>
            </div>

            <blockquote className="mt-2 text-base leading-relaxed text-foreground">
              &ldquo;{avaliacao.comentario}&rdquo;
            </blockquote>

            {avaliacao.resposta ? (
              <div className="mt-3 border-l-2 border-border pl-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                  Sua resposta
                </p>
                <p className="mt-1 text-sm text-aco">{avaliacao.resposta}</p>
              </div>
            ) : null}

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="text-sm text-muted">
                {formatarData(avaliacao.criadaEm)}
              </span>
              <Badge variant={avaliacao.visivel ? "confirmado" : "neutral"}>
                {avaliacao.visivel ? "Visível" : "Oculta"}
              </Badge>
              {renderStatusResposta(avaliacao)}
              <Badge variant="neutral">
                {ORIGEM_LABELS[avaliacao.origem]}
              </Badge>
            </div>
          </div>
        </div>

      </li>
    );
  }

  if (avaliacoes.length === 0 && totalItems === 0) {
    return (
      <ProvedorChefes acesso={acessoChefes}>
        <Panel padded={false}>
          <BalancaNotasChefe balanca={balanca} novaHref={resolveTenantHref(basePath, "/avaliacoes/novo")} />
          {acessoChefes.modo === "exemplo" ? (
            <EmptyState
              icone={<Star />}
              titulo="Nenhuma avaliação ainda"
              texto="Cadastre a primeira ou peça pros clientes avaliarem pelo site."
              acao={
                <Button href={resolveTenantHref(basePath, "/avaliacoes/novo")}>
                  Cadastrar primeira avaliação
                </Button>
              }
            />
          ) : null}
        </Panel>
      </ProvedorChefes>
    );
  }

  return (
    <ProvedorChefes acesso={acessoChefes}>
      <Panel padded={false}>
        <BalancaNotasChefe balanca={balanca} novaHref={resolveTenantHref(basePath, "/avaliacoes/novo")} />
        {isPending ? (
          <p className="px-5 py-10 text-center text-sm text-aco">Carregando avaliações...</p>
        ) : (
          <PanelRows>
            {avaliacoes.map((avaliacao) => renderAvaliacaoCard(avaliacao))}
          </PanelRows>
        )}

        <PremiumPagination
          page={page}
          totalPages={totalPages}
          totalItems={totalItems}
          onPrevious={() => navigate(Math.max(1, page - 1))}
          onNext={() => navigate(Math.min(totalPages, page + 1))}
        />
      </Panel>

      {respostaAvaliacao ? (
        <AvaliacaoRespostaModal
          tenantSlug={tenantSlug}
          avaliacao={respostaAvaliacao}
          onClose={() => setRespostaAvaliacao(null)}
        />
      ) : null}
    </ProvedorChefes>
  );
}
