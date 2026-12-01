"use client";

import { alternarStatusPlano, excluirPlano } from "@/actions/admin/planos";
import { AdminList } from "@/components/admin/admin-list";
import { Badge } from "@/components/ui/badge";
import { formatarMoeda } from "@/lib/format";
import { formatarMaxUnidades, parsePlanoFeatures } from "@/lib/plan-features";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";

export type PlanoListaItem = {
  id: string;
  nome: string;
  preco: string;
  descricao: string;
  maxUnidades: number;
  temDominioCustom: boolean;
  temCrmWhatsapp: boolean;
  destaque: boolean;
  features: string;
  ativo: boolean;
  oculto: boolean;
};

export function PlanosLista({ planos }: { planos: PlanoListaItem[] }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleToggle(id: string) {
    startTransition(async () => {
      const result = await alternarStatusPlano(id);
      if (result.success) {
        toast.success(result.message);
        router.refresh();
        return;
      }
      toast.error(result.message);
    });
  }

  function handleExcluir(plano: PlanoListaItem) {
    if (!window.confirm(`Excluir o plano "${plano.nome}"?`)) return;
    startTransition(async () => {
      const result = await excluirPlano(plano.id);
      if (result.success) {
        toast.success(result.message);
        router.refresh();
        return;
      }
      toast.error(result.message);
    });
  }

  return (
    <AdminList<PlanoListaItem>
      items={planos}
      keyExtractor={(p) => p.id}
      searchKeys={(p) => [p.nome, p.descricao]}
      searchPlaceholder="Buscar plano por nome ou descrição…"
      filters={[
        {
          id: "status",
          label: "Status",
          options: [
            { value: "ativo", label: "Ativos" },
            { value: "inativo", label: "Inativos" },
            { value: "oculto", label: "Ocultos" },
            { value: "destaque", label: "Destaque" },
          ],
        },
      ]}
      filterMatch={(plano, _id, value) => {
        if (value === "ativo") return plano.ativo;
        if (value === "inativo") return !plano.ativo;
        if (value === "oculto") return plano.oculto;
        if (value === "destaque") return plano.destaque;
        return true;
      }}
      columns={[
        {
          header: "Nome",
          cell: (p) => (
            <div>
              <p className="font-medium text-foreground">{p.nome}</p>
              <p className="mt-0.5 line-clamp-1 text-xs text-muted">
                {p.descricao}
              </p>
            </div>
          ),
        },
        {
          header: "Preço",
          cell: (p) => (
            <span className="font-medium text-foreground">
              {formatarMoeda(p.preco)}
              <span className="text-xs font-normal text-muted"> /mês</span>
            </span>
          ),
        },
        {
          header: "Features",
          cell: (p) => {
            const features = parsePlanoFeatures(p.features);
            return (
              <div className="flex flex-wrap gap-1.5">
                <span className="rounded-full bg-concreto/5 px-2 py-0.5 text-xs text-muted ring-1 ring-border">
                  {formatarMaxUnidades(p.maxUnidades)}
                </span>
                {p.temDominioCustom ? (
                  <span className="rounded-full bg-concreto/5 px-2 py-0.5 text-xs text-muted ring-1 ring-border">
                    Domínio próprio
                  </span>
                ) : null}
                {p.temCrmWhatsapp ? (
                  <span className="rounded-full bg-concreto/5 px-2 py-0.5 text-xs text-muted ring-1 ring-border">
                    CRM WhatsApp
                  </span>
                ) : null}
                <span className="text-xs text-muted">
                  · {features.length} features
                </span>
              </div>
            );
          },
        },
        {
          header: "Status",
          cell: (p) => (
            <div className="flex flex-wrap gap-1.5">
              <Badge variant={p.ativo ? "success" : "neutral"}>
                {p.ativo ? "Ativo" : "Inativo"}
              </Badge>
              {p.destaque ? (
                <span className="rounded-full bg-[#667491]/15 px-2 py-0.5 text-xs font-medium text-[#667491] ring-1 ring-[#667491]/25">
                  Destaque
                </span>
              ) : null}
              {p.oculto ? (
                <span className="rounded-full bg-concreto/10 px-2 py-0.5 text-xs font-medium text-muted ring-1 ring-border">
                  Oculto
                </span>
              ) : null}
            </div>
          ),
        },
      ]}
      actions={(p) => [
        { label: "Editar", href: `/admin/planos/${p.id}` },
        {
          label: p.ativo ? "Desativar" : "Ativar",
          onClick: () => handleToggle(p.id),
          disabled: () => isPending,
        },
        {
          label: "Excluir",
          variant: "danger",
          onClick: () => handleExcluir(p),
          disabled: () => isPending,
        },
      ]}
    />
  );
}
