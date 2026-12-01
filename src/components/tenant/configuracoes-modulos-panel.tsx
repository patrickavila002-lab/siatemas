"use client";

import { Panel, PanelRows } from "@/components/ui/panel";

import { alternarModulo, escolherModoOperacao } from "@/actions/tenant/modulos";
import { TenantFilterPill } from "@/components/tenant/tenant-filter-pill";
import { Switch } from "@/components/ui/switch";
import type { ModoOperacao } from "@/generated/prisma/client";
import {
  catalogoModulos,
  GIF_MODULO,
  isModuloFixo,
  type Modulo,
} from "@/lib/modulos-unidade";
import {
  Bath,
  BedDouble,
  CalendarDays,
  ClipboardList,
  Dog,
  Globe,
  type LucideIcon,
  Package,
  PawPrint,
  Repeat,
  Scissors,
  ShoppingBag,
  Sparkles,
  Star,
  UserRound,
  Users,
  Wallet,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

/** Ícone de linha de cada módulo (o mesmo traço da sidebar). */
const ICONE_MODULO: Record<string, LucideIcon> = {
  agenda: CalendarDays,
  atendimentos: Scissors,
  clientes: Users,
  tutores: Users,
  equipe: UserRound,
  produtos: Package,
  planos: Repeat,
  pacotes: Repeat,
  avaliacoes: Star,
  site: Globe,
  passeios: Dog,
  hospedagem: BedDouble,
  catalogo: ShoppingBag,
  pets: PawPrint,
  financeiro: Wallet,
};

function IconeModulo({ id, nicho }: { id: string; nicho: string | null }) {
  const Icone =
    id === "atendimentos" && nicho === "PETSHOP"
      ? Bath
      : id === "atendimentos" && nicho === "ESTETICA"
        ? Sparkles
        : (ICONE_MODULO[id] ?? ClipboardList);
  return (
    <span className="flex size-10 shrink-0 items-center justify-center text-aco">
      <Icone className="size-5" strokeWidth={1.9} aria-hidden />
    </span>
  );
}

/** GIF do módulo em loop, só quando o arquivo existe (sem caixa vazia). */
function ModuloGif({ modulo }: { modulo: Modulo }) {
  const [falhou, setFalhou] = useState(false);
  if (falhou) return null;
  return (
    <div className="aspect-video overflow-hidden rounded-xl">
      {/* eslint-disable-next-line @next/next/no-img-element -- GIF animado, sem otimização */}
      <img
        src={GIF_MODULO(modulo.id)}
        alt=""
        loading="lazy"
        className="h-full w-full object-cover"
        onError={() => setFalhou(true)}
      />
    </div>
  );
}

export function ConfiguracoesModulosPanel({
  tenantSlug,
  nicho = null,
  modoOperacao,
  modulosAtivos,
  gifs,
}: {
  tenantSlug: string;
  nicho?: string | null;
  /** Só a barbearia escolhe o modo; pet shop e estética não têm essa pergunta. */
  modoOperacao: ModoOperacao | null;
  modulosAtivos: string[];
  gifs: string[];
}) {
  const router = useRouter();
  const [ativos, setAtivos] = useState(() => new Set(modulosAtivos));
  const [modo, setModo] = useState(modoOperacao);
  const [, start] = useTransition();

  function alternar(id: string, ligar: boolean) {
    setAtivos((atual) => {
      const novo = new Set(atual);
      if (ligar) novo.add(id);
      else novo.delete(id);
      return novo;
    });
    start(async () => {
      const r = await alternarModulo(tenantSlug, id, ligar);
      if (!r.success) {
        toast.error(r.message);
        setAtivos(new Set(modulosAtivos));
        return;
      }
      toast.success(r.message);
      router.refresh();
    });
  }

  function trocarModo(novo: ModoOperacao) {
    if (novo === modo || !modo) return;
    setModo(novo);
    setAtivos((atual) => {
      const s = new Set(atual);
      if (novo === "AGENDAMENTO") s.add("agenda");
      else s.delete("agenda");
      return s;
    });
    start(async () => {
      const r = await escolherModoOperacao(tenantSlug, novo);
      if (!r.success) toast.error(r.message);
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      {modo ? (
        <Panel title="Como sua barbearia funciona">
          <div role="radiogroup" className="flex flex-wrap gap-2">
            <TenantFilterPill active={modo === "WALKIN"} onClick={() => trocarModo("WALKIN")}>
              Ordem de chegada
            </TenantFilterPill>
            <TenantFilterPill
              active={modo === "AGENDAMENTO"}
              onClick={() => trocarModo("AGENDAMENTO")}
            >
              Hora marcada
            </TenantFilterPill>
          </div>
        </Panel>
      ) : null}

      <Panel title="Módulos" padded={false}>
        <p className="border-b border-border px-5 py-3 text-sm text-aco">
          Ligue só o que você usa. Desligar esconde do menu e do dashboard, nenhum dado é apagado.
        </p>
        <PanelRows>
          {catalogoModulos(nicho).filter((m) => !isModuloFixo(m.id)).map((m) => {
            const ligado = ativos.has(m.id);
            const switchId = `modulo-${m.id}`;
            return (
              <li key={m.id} className="px-5 py-4">
                <div className="flex items-center gap-4">
                  <IconeModulo id={m.id} nicho={nicho} />
                  <div className="min-w-0 flex-1">
                    <label htmlFor={switchId} className="font-semibold text-foreground">
                      {m.nome}
                    </label>
                    <p className="mt-0.5 text-sm text-aco">{m.frase}</p>
                  </div>
                  <Switch
                    id={switchId}
                    checked={ligado}
                    onCheckedChange={(v) => alternar(m.id, v)}
                  />
                </div>
                {gifs.includes(m.id) ? (
                  <div className="mt-3 max-w-md">
                    <ModuloGif modulo={m} />
                  </div>
                ) : null}
              </li>
            );
          })}
        </PanelRows>
        <p className="border-t border-border px-5 py-3 text-sm text-aco">
          {nicho === "PETSHOP" || nicho === "ESTETICA"
            ? "Dashboard, Meu Site e Configurações ficam sempre ligados."
            : "Dashboard, Financeiro, Metas, Meu Site e Configurações ficam sempre ligados."}
        </p>
      </Panel>
    </div>
  );
}
