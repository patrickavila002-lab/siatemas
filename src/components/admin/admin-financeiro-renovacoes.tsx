"use client";

import { AdminCard } from "@/components/admin/admin-page-shell";
import { Badge } from "@/components/ui/badge";
import { PremiumPagination } from "@/components/ui/premium-pagination";
import type { RenovacaoAdmin } from "@/lib/admin-financeiro";
import { formatarData, formatarMoeda } from "@/lib/format";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

function variantStatus(status: RenovacaoAdmin["status"]) {
  if (status === "ativa") return "success" as const;
  if (status === "pausada") return "warning" as const;
  if (status === "pendente") return "accent" as const;
  return "cancelado" as const;
}

function rotulo(status: RenovacaoAdmin["status"]) {
  if (status === "ativa") return "Ativa";
  if (status === "pausada") return "Pausada";
  if (status === "pendente") return "Pendente";
  if (status === "vencida") return "Vencida";
  return "Cancelada";
}

export function AdminFinanceiroRenovacoes({
  itens,
  total,
  page,
  pageSize,
}: {
  itens: RenovacaoAdmin[];
  total: number;
  page: number;
  pageSize: number;
}) {
  const router = useRouter();
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const [cancelando, setCancelando] = useState<string | null>(null);

  async function cancelar(id: string) {
    if (
      !window.confirm(
        "Cancelar esta assinatura no Mercado Pago? O cliente perde a renovação automática.",
      )
    ) {
      return;
    }
    setCancelando(id);
    try {
      const res = await fetch(`/api/admin/financeiro/renovacoes/${id}/cancelar`, {
        method: "POST",
      });
      const data = (await res.json()) as { error?: string; message?: string };
      if (!res.ok) {
        toast.error(data.error ?? "Não foi possível cancelar.");
        return;
      }
      toast.success(data.message ?? "Assinatura cancelada.");
      router.refresh();
    } catch {
      toast.error("Falha ao cancelar.");
    } finally {
      setCancelando(null);
    }
  }

  function irPagina(next: number) {
    router.push(`/admin/financeiro/renovacoes?page=${next}`);
  }

  return (
    <AdminCard static className="overflow-x-auto p-0">
      {itens.length === 0 ? (
        <p className="p-5 text-[15px] text-muted">Nenhuma assinatura encontrada.</p>
      ) : (
        <table className="w-full min-w-[800px] text-left text-[15px]">
          <thead>
            <tr className="border-b border-border text-muted">
              <th className="px-3 py-3 font-medium">Cliente</th>
              <th className="px-3 py-3 font-medium">Plano</th>
              <th className="px-3 py-3 font-medium">Valor</th>
              <th className="px-3 py-3 font-medium">Próxima cobrança</th>
              <th className="px-3 py-3 font-medium">Status</th>
              <th className="px-3 py-3 font-medium">Ações</th>
            </tr>
          </thead>
          <tbody>
            {itens.map((s) => (
              <tr key={s.id} className="border-b border-border/70">
                <td className="px-3 py-3">
                  <p className="font-medium">{s.clienteNome}</p>
                  <p className="text-sm text-muted">{s.clienteEmail}</p>
                </td>
                <td className="px-3 py-3">{s.planoNome}</td>
                <td className="px-3 py-3">{formatarMoeda(s.valor)}</td>
                <td className="px-3 py-3">
                  {s.proximaCobranca ? formatarData(s.proximaCobranca) : "—"}
                </td>
                <td className="px-3 py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={variantStatus(s.status)}>{rotulo(s.status)}</Badge>
                    {s.cobrancaFalhou ? (
                      <Badge variant="error">Cobrança falhou</Badge>
                    ) : null}
                  </div>
                </td>
                <td className="px-3 py-3">
                  {s.status === "ativa" || s.status === "pausada" || s.status === "pendente" ? (
                    <button
                      type="button"
                      className="text-[15px] font-medium text-red-600 underline disabled:opacity-50"
                      disabled={cancelando === s.id}
                      onClick={() => void cancelar(s.id)}
                    >
                      {cancelando === s.id ? "Cancelando…" : "Cancelar"}
                    </button>
                  ) : (
                    "—"
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <div className="p-4">
        <PremiumPagination
          page={page}
          totalPages={totalPages}
          totalItems={total}
          onPrevious={() => irPagina(Math.max(1, page - 1))}
          onNext={() => irPagina(Math.min(totalPages, page + 1))}
        />
      </div>
    </AdminCard>
  );
}
