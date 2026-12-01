"use client";

import type { ApresentacaoBillingUi } from "@/lib/apresentacao-billing";
import { formatarMoeda } from "@/lib/format";
import type { ReactNode } from "react";
import {
  ArrowUpRight,
  CreditCard,
  History,
  Sparkles,
  Wallet,
} from "lucide-react";

type HeroResumoBillingProps = {
  apresentacao: ApresentacaoBillingUi;
  valorMensal: number;
  nomePlano?: string | null;
  dataRenovacao?: string | null;
  metodoPagamento?: "CARTAO" | "PIX" | "BOLETO" | null;
  onIrParaPlano: () => void;
};

function Cell({
  rotulo,
  titulo,
  metrica,
  contexto,
  onClick,
  icone,
}: {
  rotulo: string;
  titulo: string;
  metrica?: string;
  contexto: string;
  onClick?: () => void;
  icone: ReactNode;
}) {
  const body = (
    <>
      <span className="plataforma-insights-cell__icon" aria-hidden>
        {icone}
      </span>
      <span className="plataforma-insights-cell__body">
        <span className="plataforma-insights-cell__rotulo">{rotulo}</span>
        <span className="plataforma-insights-cell__headline" title={titulo}>
          {titulo}
        </span>
        {metrica ? (
          <span className="plataforma-insights-cell__metrica">{metrica}</span>
        ) : null}
        <span className="plataforma-insights-cell__contexto" title={contexto}>
          {contexto}
        </span>
      </span>
      {onClick ? (
        <ArrowUpRight className="plataforma-insights-cell__arrow" aria-hidden />
      ) : null}
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="plataforma-insights-cell cursor-pointer border-0 bg-transparent text-left font-inherit"
        data-insight-type="eficiencia"
        data-insight-modo="base"
        data-insight-ready="true"
        title={contexto}
      >
        {body}
      </button>
    );
  }

  return (
    <div
      className="plataforma-insights-cell"
      data-insight-type="eficiencia"
      data-insight-modo="base"
      data-insight-ready="true"
      title={contexto}
    >
      {body}
    </div>
  );
}

/**
 * Resumo do topo do dashboard (Início) — mesma precedência do Meu Plano.
 */
export function HeroResumoBilling({
  apresentacao,
  valorMensal,
  nomePlano,
  dataRenovacao,
  metodoPagamento,
  onIrParaPlano,
}: HeroResumoBillingProps) {
  let titulo = "Escolha um plano";
  let metrica: string | undefined;
  let contexto = "Ver planos disponíveis";
  let rotulo = "Plano";

  switch (apresentacao.modo) {
    case "tentativa_em_curso":
      rotulo = "Pagamento";
      titulo = "Estamos processando seu pagamento";
      contexto = "Ver detalhes em Meu Plano";
      break;
    case "plano_ativo": {
      rotulo = "Assinatura";
      titulo = nomePlano?.trim() || "Plano ativo";
      metrica = `${formatarMoeda(valorMensal)}/mês`;
      const metodo =
        metodoPagamento === "PIX"
          ? "Pix"
          : metodoPagamento === "BOLETO"
            ? "boleto"
            : "cartão";
      contexto = dataRenovacao
        ? `Próxima cobrança em ${new Date(dataRenovacao).toLocaleDateString("pt-BR")} · ${metodo}`
        : `Cobrança via ${metodo}`;
      break;
    }
    case "trial":
      rotulo = "Teste";
      titulo =
        apresentacao.diasRestantes === 1
          ? "1 dia restante"
          : `${apresentacao.diasRestantes} dias restantes`;
      metrica =
        apresentacao.diasRestantes === 1
          ? "1 dia"
          : `${apresentacao.diasRestantes} dias`;
      contexto = `Expira em ${new Date(apresentacao.trialExpiraEm).toLocaleDateString("pt-BR")}`;
      break;
    case "cancelado_com_acesso":
      rotulo = "Acesso";
      titulo = "Assinatura cancelada";
      metrica =
        apresentacao.diasRestantes === 1
          ? "1 dia"
          : `${apresentacao.diasRestantes} dias`;
      contexto = `Acesso ao ${apresentacao.planoAnterior.nome} até ${new Date(apresentacao.acessoAte).toLocaleDateString("pt-BR")}. Ver detalhes em Meu Plano`;
      break;
    case "tentativa_falhou_com_acesso":
      rotulo = "Acesso";
      titulo = "Última tentativa falhou";
      metrica =
        apresentacao.diasRestantes === 1
          ? "1 dia"
          : `${apresentacao.diasRestantes} dias`;
      contexto = "Ver detalhes em Meu Plano";
      break;
    case "sem_plano":
      rotulo = "Plano";
      titulo = "Escolha um plano";
      contexto = "Comece escolhendo um plano em Meu Plano";
      break;
  }

  return (
    <section
      className="plataforma-insights plataforma-insights--strip plataforma-insights--cells-3 dashboard-inicio-insights"
      aria-label="Resumo da assinatura"
      data-apresentacao-modo={apresentacao.modo}
    >
      <div className="plataforma-insights-strip__sheen" aria-hidden />
      <div className="plataforma-insights-strip__inner">
        <div className="plataforma-insights-strip__brand">
          <span className="plataforma-insights-strip__sigil" aria-hidden>
            <Sparkles className="h-3.5 w-3.5" />
          </span>
          <div className="plataforma-insights-strip__brand-copy">
            <span className="plataforma-insights-strip__eyebrow">
              Vellum IA Insights
            </span>
            <span className="plataforma-insights-strip__periodo">Assinatura</span>
          </div>
        </div>

        <div className="plataforma-insights-strip__cells">
          <Cell
            rotulo={rotulo}
            titulo={titulo}
            metrica={metrica}
            contexto={contexto}
            onClick={onIrParaPlano}
            icone={
              apresentacao.modo === "plano_ativo" ? (
                <Wallet className="h-4 w-4" />
              ) : apresentacao.modo === "tentativa_em_curso" ? (
                <History className="h-4 w-4" />
              ) : (
                <CreditCard className="h-4 w-4" />
              )
            }
          />
        </div>
      </div>
    </section>
  );
}
