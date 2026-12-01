"use client";

import { AdminCard } from "@/components/admin/admin-page-shell";
import { Badge } from "@/components/ui/badge";
import { PremiumPagination } from "@/components/ui/premium-pagination";
import type { TransacaoAdmin } from "@/lib/admin-financeiro";
import { formatarDataHora, formatarMoeda } from "@/lib/format";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

type Filtros = {
  inicio: string;
  fim: string;
  tipo: string;
  status: string;
  metodo: string;
  page: number;
};

function badgeStatus(status: TransacaoAdmin["status"]) {
  if (status === "pago") return "success" as const;
  if (status === "pendente") return "warning" as const;
  if (status === "reembolsado") return "neutral" as const;
  return "error" as const;
}

function rotuloTipo(tipo: TransacaoAdmin["tipo"]) {
  if (tipo === "NICHO") return "Nicho";
  if (tipo === "FERRAMENTA") return "Ferramenta";
  return "Serviço";
}

function rotuloStatus(status: TransacaoAdmin["status"]) {
  if (status === "pago") return "Pago";
  if (status === "pendente") return "Pendente";
  if (status === "reembolsado") return "Reembolsado";
  return "Recusado";
}

function transacaoTipoNf(tipo: TransacaoAdmin["tipo"]) {
  if (tipo === "NICHO") return "SUBSCRIPTION";
  if (tipo === "FERRAMENTA") return "FERRAMENTA";
  return "SERVICO";
}

export function AdminFinanceiroTransacoes({
  itens,
  total,
  page,
  pageSize,
  filtros,
}: {
  itens: TransacaoAdmin[];
  total: number;
  page: number;
  pageSize: number;
  filtros: Filtros;
}) {
  const router = useRouter();
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const [uploadingId, setUploadingId] = useState<string | null>(null);

  function aplicar(next: Partial<Filtros>) {
    const merged = { ...filtros, ...next, page: next.page ?? 1 };
    const params = new URLSearchParams();
    params.set("inicio", merged.inicio);
    params.set("fim", merged.fim);
    if (merged.tipo) params.set("tipo", merged.tipo);
    if (merged.status) params.set("status", merged.status);
    if (merged.metodo) params.set("metodo", merged.metodo);
    if (merged.page > 1) params.set("page", String(merged.page));
    router.push(`/admin/financeiro/transacoes?${params.toString()}`);
  }

  const csvHref = `/api/admin/financeiro/transacoes?${new URLSearchParams({
    inicio: filtros.inicio,
    fim: filtros.fim,
    ...(filtros.tipo ? { tipo: filtros.tipo } : {}),
    ...(filtros.status ? { status: filtros.status } : {}),
    ...(filtros.metodo ? { metodo: filtros.metodo } : {}),
    format: "csv",
  }).toString()}`;

  async function anexarNf(item: TransacaoAdmin, file: File, numero: string) {
    setUploadingId(item.id);
    try {
      const body = new FormData();
      body.set("arquivo", file);
      body.set("transacaoTipo", transacaoTipoNf(item.tipo));
      body.set("transacaoId", item.id);
      body.set("accountId", item.accountId);
      if (numero.trim()) body.set("numero", numero.trim());
      const res = await fetch("/api/admin/financeiro/notas", {
        method: "POST",
        body,
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast.error(data.error ?? "Não foi possível anexar a NF.");
        return;
      }
      toast.success("Nota fiscal anexada.");
      router.refresh();
    } catch {
      toast.error("Falha no upload da NF.");
    } finally {
      setUploadingId(null);
    }
  }

  return (
    <div className="space-y-4">
      <AdminCard static className="p-4">
        <form
          className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6"
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget;
            aplicar({
              inicio: (form.elements.namedItem("inicio") as HTMLInputElement).value,
              fim: (form.elements.namedItem("fim") as HTMLInputElement).value,
              tipo: (form.elements.namedItem("tipo") as HTMLSelectElement).value,
              status: (form.elements.namedItem("status") as HTMLSelectElement).value,
              metodo: (form.elements.namedItem("metodo") as HTMLSelectElement).value,
              page: 1,
            });
          }}
        >
          <label className="text-[15px]">
            <span className="mb-1 block font-medium">De</span>
            <input
              name="inicio"
              type="date"
              defaultValue={filtros.inicio}
              className="w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-[15px]"
            />
          </label>
          <label className="text-[15px]">
            <span className="mb-1 block font-medium">Até</span>
            <input
              name="fim"
              type="date"
              defaultValue={filtros.fim}
              className="w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-[15px]"
            />
          </label>
          <label className="text-[15px]">
            <span className="mb-1 block font-medium">Tipo</span>
            <select
              name="tipo"
              defaultValue={filtros.tipo}
              className="w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-[15px]"
            >
              <option value="">Todos</option>
              <option value="NICHO">Nicho</option>
              <option value="FERRAMENTA">Ferramenta</option>
              <option value="SERVICO">Serviço</option>
            </select>
          </label>
          <label className="text-[15px]">
            <span className="mb-1 block font-medium">Status</span>
            <select
              name="status"
              defaultValue={filtros.status}
              className="w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-[15px]"
            >
              <option value="">Todos</option>
              <option value="pago">Pago</option>
              <option value="pendente">Pendente</option>
              <option value="recusado">Recusado</option>
              <option value="reembolsado">Reembolsado</option>
            </select>
          </label>
          <label className="text-[15px]">
            <span className="mb-1 block font-medium">Método</span>
            <select
              name="metodo"
              defaultValue={filtros.metodo}
              className="w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-[15px]"
            >
              <option value="">Todos</option>
              <option value="PIX">Pix</option>
              <option value="CARTAO">Cartão</option>
            </select>
          </label>
          <div className="flex items-end gap-2">
            <button
              type="submit"
              className="rounded-xl bg-[#667491] px-4 py-2.5 text-[15px] font-medium text-white"
            >
              Filtrar
            </button>
            <a
              href={csvHref}
              className="rounded-xl border border-border px-4 py-2.5 text-[15px] font-medium"
            >
              CSV
            </a>
          </div>
        </form>
      </AdminCard>

      <AdminCard static className="overflow-x-auto p-0">
        {itens.length === 0 ? (
          <p className="p-5 text-[15px] text-muted">Nenhuma transação no período.</p>
        ) : (
          <table className="w-full min-w-[860px] text-left text-[15px]">
            <thead>
              <tr className="border-b border-border text-muted">
                <th className="px-3 py-3 font-medium">Data</th>
                <th className="px-3 py-3 font-medium">Cliente</th>
                <th className="px-3 py-3 font-medium">Tipo</th>
                <th className="px-3 py-3 font-medium">Descrição</th>
                <th className="px-3 py-3 font-medium">Valor</th>
                <th className="px-3 py-3 font-medium">Método</th>
                <th className="px-3 py-3 font-medium">Status</th>
                <th className="px-3 py-3 font-medium">ID MP</th>
                <th className="px-3 py-3 font-medium">NF</th>
              </tr>
            </thead>
            <tbody>
              {itens.map((item) => (
                <tr key={`${item.tipo}-${item.id}`} className="border-b border-border/70">
                  <td className="px-3 py-3 whitespace-nowrap">
                    {formatarDataHora(item.data)}
                  </td>
                  <td className="px-3 py-3">
                    <p className="font-medium">{item.clienteNome}</p>
                    <p className="text-sm text-muted">{item.clienteEmail}</p>
                  </td>
                  <td className="px-3 py-3">{rotuloTipo(item.tipo)}</td>
                  <td className="px-3 py-3">{item.descricao}</td>
                  <td className="px-3 py-3">{formatarMoeda(item.valor)}</td>
                  <td className="px-3 py-3">{item.metodo}</td>
                  <td className="px-3 py-3">
                    <Badge variant={badgeStatus(item.status)}>
                      {rotuloStatus(item.status)}
                    </Badge>
                  </td>
                  <td className="px-3 py-3 font-mono text-sm">{item.mpId ?? "—"}</td>
                  <td className="px-3 py-3">
                    {item.notaArquivo ? (
                      <a
                        href={item.notaArquivo}
                        className="text-[#667491] underline"
                        target="_blank"
                        rel="noreferrer"
                      >
                        Ver PDF
                      </a>
                    ) : (
                      <label className="cursor-pointer text-[#667491] underline">
                        {uploadingId === item.id ? "Enviando…" : "Anexar"}
                        <input
                          type="file"
                          accept="application/pdf"
                          className="hidden"
                          disabled={uploadingId === item.id}
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            const numero = window.prompt("Número da NF (opcional)") ?? "";
                            void anexarNf(item, file, numero);
                            e.target.value = "";
                          }}
                        />
                      </label>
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
            onPrevious={() => aplicar({ page: Math.max(1, page - 1) })}
            onNext={() => aplicar({ page: Math.min(totalPages, page + 1) })}
          />
        </div>
      </AdminCard>
    </div>
  );
}
