"use client";

import {
  alternarFundadorEncerrado,
  criarLoteFundador,
} from "@/actions/admin/fundador-lotes";
import { AdminCard } from "@/components/admin/admin-page-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PANEL_INPUT_CLASS } from "@/components/ui/panel-input";
import { formatarMoeda } from "@/lib/format";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";

const NICHOS = [
  { id: "BARBEARIA", label: "Barbearia" },
  { id: "PETSHOP", label: "Pet shop" },
  { id: "ESTETICA", label: "Estética" },
] as const;

type NichoId = (typeof NICHOS)[number]["id"];

export type LoteAdminItem = {
  planoId: string;
  lote: number;
  preco: number;
  vagasTotal: number;
  usadasPorNicho: Record<NichoId, number>;
  /** Nichos em que este é o lote ativo agora. */
  ativoEm: NichoId[];
};

export function FundadorLotesAdmin({
  lotes,
  encerrado,
}: {
  lotes: LoteAdminItem[];
  encerrado: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [formAberto, setFormAberto] = useState(false);
  const [preco, setPreco] = useState("");
  const [vagas, setVagas] = useState("15");

  function criar(e: FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await criarLoteFundador({
        preco: preco.replace(",", "."),
        maxVagas: vagas,
      });
      if (!res.success) {
        toast.error(res.message);
        return;
      }
      toast.success(res.message);
      setFormAberto(false);
      setPreco("");
      router.refresh();
    });
  }

  function alternarEncerrado() {
    const encerrar = !encerrado;
    if (
      encerrar &&
      !window.confirm(
        "Encerrar o Fundador? A home e o quiz param de oferecer em todos os nichos. Quem já ganhou a oferta mantém.",
      )
    ) {
      return;
    }
    startTransition(async () => {
      const res = await alternarFundadorEncerrado(encerrar);
      if (res.success) toast.success(res.message);
      else toast.error(res.message);
      router.refresh();
    });
  }

  return (
    <AdminCard static className="p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-foreground">
            Lotes do Fundador
          </h2>
          <p className="mt-0.5 text-sm text-muted">
            Vagas contadas por nicho. Quando um lote esgota num nicho, o próximo
            passa a valer nele.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant={encerrado ? "secondary" : "destructive"}
            size="sm"
            disabled={pending}
            onClick={alternarEncerrado}
          >
            {encerrado ? "Reabrir Fundador" : "Encerrar Fundador"}
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={pending}
            onClick={() => setFormAberto((v) => !v)}
            aria-expanded={formAberto}
          >
            Novo lote
          </Button>
        </div>
      </div>

      {encerrado ? (
        <p className="mt-4 rounded-xl bg-amber-500/10 px-4 py-3 text-sm text-foreground ring-1 ring-amber-500/30">
          Fundador encerrado: nenhum lote está sendo oferecido. A home mostra só
          os dias grátis.
        </p>
      ) : null}

      {formAberto ? (
        <form
          onSubmit={criar}
          className="mt-4 grid gap-3 rounded-xl border border-border p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
        >
          <label className="block text-sm font-medium text-foreground">
            Preço por mês (R$)
            <input
              className={`${PANEL_INPUT_CLASS} mt-1`}
              inputMode="decimal"
              value={preco}
              onChange={(e) => setPreco(e.target.value)}
              placeholder="0,00"
              required
            />
          </label>
          <label className="block text-sm font-medium text-foreground">
            Vagas por nicho
            <input
              className={`${PANEL_INPUT_CLASS} mt-1`}
              inputMode="numeric"
              value={vagas}
              onChange={(e) => setVagas(e.target.value)}
              required
            />
          </label>
          <div className="flex gap-2">
            <Button type="submit" size="sm" disabled={pending}>
              Criar lote
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setFormAberto(false)}
            >
              Cancelar
            </Button>
          </div>
          <p className="text-xs text-muted sm:col-span-3">
            Recursos iguais aos do plano mais alto da vitrine.
          </p>
        </form>
      ) : null}

      {lotes.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted">Nenhum lote cadastrado.</p>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs uppercase tracking-widest text-muted">
                <th className="py-2 pr-3 font-medium">Lote</th>
                <th className="py-2 pr-3 font-medium">Preço</th>
                <th className="py-2 pr-3 font-medium">Vagas</th>
                {NICHOS.map((n) => (
                  <th key={n.id} className="py-2 pr-3 font-medium">
                    {n.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {lotes.map((l) => (
                <tr key={l.planoId} className="border-b border-border last:border-0">
                  <td className="py-3 pr-3 font-semibold text-foreground">Lote {l.lote}</td>
                  <td className="py-3 pr-3 tabular-nums">{formatarMoeda(l.preco)}/mês</td>
                  <td className="py-3 pr-3 tabular-nums">{l.vagasTotal} por nicho</td>
                  {NICHOS.map((n) => {
                    const usadas = l.usadasPorNicho[n.id];
                    const esgotado = usadas >= l.vagasTotal;
                    const ativo = l.ativoEm.includes(n.id);
                    return (
                      <td key={n.id} className="py-3 pr-3">
                        <span className="tabular-nums text-foreground">
                          {usadas} usadas
                        </span>{" "}
                        {esgotado ? (
                          <Badge variant="cancelado">Esgotado</Badge>
                        ) : ativo ? (
                          <Badge variant="success">Ativo</Badge>
                        ) : (
                          <Badge variant="neutral">Na fila</Badge>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AdminCard>
  );
}
