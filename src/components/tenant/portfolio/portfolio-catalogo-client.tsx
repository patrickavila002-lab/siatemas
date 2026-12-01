"use client";

import { EmptyState } from "@/components/ui/empty-state";
import { Panel } from "@/components/ui/panel";

import {
  atualizarItemPortfolio,
  criarItemPortfolio,
  listarItensPortfolio,
  listarOpcoesPortfolio,
  reordenarPortfolio,
} from "@/actions/tenant/portfolio";
import { PortfolioForm } from "@/components/tenant/portfolio/portfolio-form";
import { PortfolioFormModal } from "@/components/tenant/portfolio/portfolio-form-modal";
import { PortfolioItemCard } from "@/components/tenant/portfolio/portfolio-item-card";
import { FaltaChefe, ProvedorChefes } from "@/components/chefes/chefe-ui";
import { LegendaPortfolio } from "@/components/chefes/legenda-portfolio";
import { SKILLS_REDES_NO_PAINEL, type AcessoChefes } from "@/lib/chefes/painel/tipos";
import { Button } from "@/components/ui/button";
import { PANEL_INPUT_CLASS, PANEL_SELECT_CLASS } from "@/components/ui/panel-input";
import type { PortfolioFormPrefill } from "@/components/tenant/portfolio/portfolio-form";
import type { PortfolioItemListagem } from "@/lib/portfolio";
import { Images } from "lucide-react";
import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import { toast } from "sonner";

type Opcao = { id: string; nome: string };

type PortfolioCatalogoClientProps = {
  tenantSlug: string;
  prefill?: PortfolioFormPrefill;
  servicosLabel?: string;
  /** Editora Pauta nos cards (legenda do Instagram). */
  acessoChefes?: AcessoChefes;
  nomeNegocio?: string;
};

export function PortfolioCatalogoClient({
  tenantSlug,
  prefill,
  servicosLabel = "serviços",
  acessoChefes,
  nomeNegocio = "",
}: PortfolioCatalogoClientProps) {
  const servicosLabelLower = servicosLabel.toLowerCase();
  const [itens, setItens] = useState<PortfolioItemListagem[]>([]);
  const [servicos, setServicos] = useState<Opcao[]>([]);
  const [profissionais, setProfissionais] = useState<Opcao[]>([]);
  const [profissionalId, setProfissionalId] = useState("");
  const [servicoId, setServicoId] = useState("");
  const [periodoInicio, setPeriodoInicio] = useState("");
  const [periodoFim, setPeriodoFim] = useState("");
  const [recarregando, setCarregando] = useState(false);
  const [formAberto, setFormAberto] = useState(Boolean(prefill));
  const [editando, setEditando] = useState<PortfolioItemListagem | null>(null);
  const [pending, startTransition] = useTransition();

  const carregar = useCallback(async () => {
    setCarregando(true);
    const lista = await listarItensPortfolio(tenantSlug, {
      profissionalId: profissionalId || undefined,
      servicoId: servicoId || undefined,
      periodoInicio: periodoInicio || undefined,
      periodoFim: periodoFim || undefined,
    });
    setItens(lista);
    setCarregando(false);
  }, [periodoFim, periodoInicio, profissionalId, servicoId, tenantSlug]);

  // Filtros mudaram: busca de novo; "carregando" sai da chave ainda não carregada.
  const chaveFiltros = [profissionalId, servicoId, periodoInicio, periodoFim].join("|");
  const [chaveCarregada, setChaveCarregada] = useState<string | null>(null);
  useEffect(() => {
    let vivo = true;
    void listarItensPortfolio(tenantSlug, {
      profissionalId: profissionalId || undefined,
      servicoId: servicoId || undefined,
      periodoInicio: periodoInicio || undefined,
      periodoFim: periodoFim || undefined,
    }).then((lista) => {
      if (!vivo) return;
      setItens(lista);
      setChaveCarregada(chaveFiltros);
    });
    return () => {
      vivo = false;
    };
  }, [chaveFiltros, periodoFim, periodoInicio, profissionalId, servicoId, tenantSlug]);
  const carregando = recarregando || chaveCarregada !== chaveFiltros;

  useEffect(() => {
    void listarOpcoesPortfolio(tenantSlug).then((opcoes) => {
      setServicos(opcoes.servicos);
      setProfissionais(opcoes.profissionais);
    });
  }, [tenantSlug]);

  const publicos = useMemo(
    () => itens.filter((item) => item.publicoOnePage),
    [itens],
  );

  function fecharForm() {
    setFormAberto(false);
    setEditando(null);
  }

  function handleSubmit(formData: FormData) {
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

  function mover(id: string, direcao: "up" | "down") {
    const ids = publicos.map((item) => item.id);
    const index = ids.indexOf(id);
    const alvo = direcao === "up" ? index - 1 : index + 1;
    if (index < 0 || alvo < 0 || alvo >= ids.length) return;
    const next = [...ids];
    [next[index], next[alvo]] = [next[alvo], next[index]];
    startTransition(async () => {
      const result = await reordenarPortfolio(tenantSlug, next);
      if (result.success) await carregar();
      else toast.error(result.message);
    });
  }

  const conteudo = (
    <Panel
      title="Portfólio"
      padded={false}
      action={
        <Button type="button" variant="secondary" size="sm" onClick={() => setFormAberto(true)}>
          Novo item
        </Button>
      }
    >
      <div className="flex flex-col gap-3 border-b border-border px-5 py-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <select
            className={PANEL_SELECT_CLASS}
            value={profissionalId}
            onChange={(event) => setProfissionalId(event.target.value)}
            aria-label="Filtrar por profissional"
          >
            <option value="">Todas as profissionais</option>
            {profissionais.map((pro) => (
              <option key={pro.id} value={pro.id}>
                {pro.nome}
              </option>
            ))}
          </select>
          <select
            className={PANEL_SELECT_CLASS}
            value={servicoId}
            onChange={(event) => setServicoId(event.target.value)}
            aria-label={`Filtrar por ${servicosLabelLower.slice(0, -1)}`}
          >
            <option value="">Todos os {servicosLabelLower}</option>
            {servicos.map((servico) => (
              <option key={servico.id} value={servico.id}>
                {servico.nome}
              </option>
            ))}
          </select>
          <input
            type="date"
            className={PANEL_INPUT_CLASS}
            value={periodoInicio}
            onChange={(event) => setPeriodoInicio(event.target.value)}
            aria-label="Período inicial"
          />
          <input
            type="date"
            className={PANEL_INPUT_CLASS}
            value={periodoFim}
            onChange={(event) => setPeriodoFim(event.target.value)}
            aria-label="Período final"
          />
        </div>
      </div>
      <div className="p-5">

      {carregando ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <div
              key={index}
              className="h-64 animate-pulse rounded-2xl bg-concreto/5"
              aria-hidden
            />
          ))}
          <p className="sr-only">Carregando portfolio…</p>
        </div>
      ) : itens.length === 0 && acessoChefes && SKILLS_REDES_NO_PAINEL ? (
        <FaltaChefe
          id="pauta"
          className="rounded-xl border border-[var(--chefe-linha)] bg-[var(--chefe-suave)] px-4 py-3"
          texto="Adicione um trabalho com a foto do depois e eu escrevo a legenda para o Instagram."
          rotulo="Novo item"
          onClick={() => setFormAberto(true)}
        />
      ) : itens.length === 0 ? (
        <EmptyState
          icone={<Images />}
          titulo="Nenhum trabalho no portfólio ainda"
          texto="Adicione fotos de antes e depois para montar a vitrine."
          acao={
            <Button type="button" onClick={() => setFormAberto(true)}>
              Novo item
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {itens.map((item) => (
            <PortfolioItemCard
              key={item.id}
              tenantSlug={tenantSlug}
              item={item}
              mostrarCliente
              mostrarSetas={item.publicoOnePage}
              pending={pending}
              onEdit={(selecionado) => {
                setEditando(selecionado);
                setFormAberto(true);
              }}
              onChanged={() => void carregar()}
              onMove={(direcao) => mover(item.id, direcao)}
              legenda={
                acessoChefes && SKILLS_REDES_NO_PAINEL ? (
                  <LegendaPortfolio
                    tenantSlug={tenantSlug}
                    itemId={item.id}
                    foto={item.fotoDepois}
                    nomeNegocio={nomeNegocio}
                  />
                ) : null
              }
            />
          ))}
        </div>
      )}

      {formAberto ? (
        <PortfolioFormModal
          title={editando ? "Editar item" : "Novo item do portfolio"}
          description="A foto depois é obrigatória. A foto antes e o cliente são opcionais."
          onClose={fecharForm}
        >
          <PortfolioForm
            tenantSlug={tenantSlug}
            item={editando}
            prefill={editando ? undefined : prefill}
            servicos={servicos}
            profissionais={profissionais}
            pending={pending}
            onCancel={fecharForm}
            onSubmit={handleSubmit}
          />
        </PortfolioFormModal>
      ) : null}
      </div>
    </Panel>
  );

  return acessoChefes ? <ProvedorChefes acesso={acessoChefes}>{conteudo}</ProvedorChefes> : conteudo;
}
