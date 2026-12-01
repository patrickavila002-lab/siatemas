"use client";

import { VenderProdutoFolha } from "@/components/tenant/agendamento-acoes";
import { ShoppingBag } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

/** "Vender produto" em qualquer momento da estadia (não só com o pet chamado). */
export function VenderNaEstadia({
  tenantSlug,
  agendamentoId,
  tutorNome,
}: {
  tenantSlug: string;
  agendamentoId: string;
  tutorNome: string;
}) {
  const router = useRouter();
  const [aberto, setAberto] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setAberto(true)}
        className="inline-flex items-center gap-1.5 rounded-lg border border-concreto/10 px-2.5 py-1.5 text-sm text-aco hover:text-foreground"
      >
        <ShoppingBag size={14} aria-hidden />
        Vender produto
      </button>
      {aberto ? (
        <VenderProdutoFolha
          tenantSlug={tenantSlug}
          alvo={{ agendamentoId, clienteNome: tutorNome }}
          onClose={() => setAberto(false)}
          onVendido={() => router.refresh()}
        />
      ) : null}
    </>
  );
}
