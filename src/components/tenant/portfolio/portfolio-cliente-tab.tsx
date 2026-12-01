"use client";

import {
  atualizarItemPortfolio,
  criarItemPortfolio,
  listarItensPortfolioCliente,
  listarOpcoesPortfolio,
} from "@/actions/tenant/portfolio";
import { PortfolioForm } from "@/components/tenant/portfolio/portfolio-form";
import { PortfolioFormModal } from "@/components/tenant/portfolio/portfolio-form-modal";
import { PortfolioItemCard } from "@/components/tenant/portfolio/portfolio-item-card";
import { Button } from "@/components/ui/button";
import { PremiumEmptyState } from "@/components/ui/premium-table";
import type { PortfolioItemListagem } from "@/lib/portfolio";
import { Images } from "lucide-react";
import { useCallback, useEffect, useState, useTransition } from "react";
import { toast } from "sonner";

type Opcao = { id: string; nome: string };

export function PortfolioClienteTab({
  tenantSlug,
  clienteId,
  clienteNome,
}: {
  tenantSlug: string;
  clienteId: string;
  clienteNome: string;
}) {
  const [itens, setItens] = useState<PortfolioItemListagem[]>([]);
  const [servicos, setServicos] = useState<Opcao[]>([]);
  const [profissionais, setProfissionais] = useState<Opcao[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [formAberto, setFormAberto] = useState(false);
  const [editando, setEditando] = useState<PortfolioItemListagem | null>(null);
  const [pending, startTransition] = useTransition();

  const carregar = useCallback(async () => {
    setCarregando(true);
    const lista = await listarItensPortfolioCliente(tenantSlug, clienteId);
    setItens(lista);
    setCarregando(false);
  }, [clienteId, tenantSlug]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  useEffect(() => {
    void listarOpcoesPortfolio(tenantSlug).then((opcoes) => {
      setServicos(opcoes.servicos);
      setProfissionais(opcoes.profissionais);
    });
  }, [tenantSlug]);

  function fecharForm() {
    setFormAberto(false);
    setEditando(null);
  }

  function handleSubmit(formData: FormData) {
    formData.set("clienteId", clienteId);
    startTransition(async () => {
      const result = editando
        ? await atualizarItemPortfolio(tenantSlug, editando.id, formData)
        : await criarItemPortfolio(tenantSlug, formData);
      if (result.success) {
        toast.success(result.message);
        fecharForm();
        await carregar();
      } else {
        toast.error(result.message);
      }
    });
  }

  if (carregando) {
    return <p className="text-sm text-muted">Carregando portfolio…</p>;
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button type="button" size="sm" onClick={() => setFormAberto(true)}>
          Adicionar ao portfolio
        </Button>
      </div>

      {itens.length === 0 ? (
        <PremiumEmptyState>
          <Images className="mx-auto mb-3 h-7 w-7 text-aco" />
          <p>Nenhum trabalho vinculado a esta cliente.</p>
        </PremiumEmptyState>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {itens.map((item) => (
            <PortfolioItemCard
              key={item.id}
              tenantSlug={tenantSlug}
              item={item}
              pending={pending}
              onEdit={(selecionado) => {
                setEditando(selecionado);
                setFormAberto(true);
              }}
              onChanged={() => void carregar()}
            />
          ))}
        </div>
      )}

      {formAberto ? (
        <PortfolioFormModal
          title={editando ? "Editar item" : "Adicionar ao portfolio"}
          onClose={fecharForm}
        >
          <PortfolioForm
            tenantSlug={tenantSlug}
            item={editando}
            prefill={
              editando
                ? undefined
                : { clienteId, clienteNome }
            }
            servicos={servicos}
            profissionais={profissionais}
            pending={pending}
            onCancel={fecharForm}
            onSubmit={handleSubmit}
          />
        </PortfolioFormModal>
      ) : null}
    </div>
  );
}
