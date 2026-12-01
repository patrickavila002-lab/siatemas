"use client";

import type { Recursos } from "@/lib/recursos";
import { MARCA } from "@/marca";
import { cn } from "@/lib/cn";
import {
  BarChart3, BookOpen, Bot, Building2, FileText, GraduationCap, Handshake, LifeBuoy, LogOut, Megaphone,
  Menu, Package, Settings, ToggleRight, Users, Wallet, Wrench, X, type LucideIcon,
} from "lucide-react";
import { signOut } from "next-auth/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

type Item = { href: string; rotulo: string; Icone: LucideIcon; tambem?: string[]; aviso?: number };

export function AdminSidebar({ saquesPendentes, chamadosAbertos, recursos }: { saquesPendentes: number; chamadosAbertos: number; recursos: Recursos }) {
  const caminho = usePathname();
  const [aberta, setAberta] = useState(false);
  const b = recursos;
  const itens: (Item | false)[] = [
    { href: "/admin", rotulo: "Visão geral", Icone: BarChart3 },
    { href: "/admin/contas", rotulo: "Clientes", Icone: Building2, tambem: ["/admin/clientes", "/admin/dominios", "/admin/pacotes"] },
    { href: "/admin/planos", rotulo: "Planos", Icone: BookOpen },
    { href: "/admin/financeiro", rotulo: "Financeiro", Icone: Wallet },
    { href: "/admin/chamados", rotulo: "Chamados", Icone: LifeBuoy, aviso: chamadosAbertos },
    b.artigos && { href: "/admin/artigos", rotulo: "Artigos", Icone: FileText },
    b.afiliados && { href: "/admin/afiliados", rotulo: "Afiliados", Icone: Handshake, aviso: saquesPendentes },
    b.campanhas && { href: "/admin/campanhas", rotulo: "Campanhas", Icone: Megaphone },
    b.aulas && { href: "/admin/conteudo", rotulo: "Aulas", Icone: GraduationCap, tambem: ["/admin/aprendizado"] },
    b.ferramentas && { href: "/admin/ferramentas", rotulo: "Ferramentas", Icone: Package },
    b.servicos && { href: "/admin/servicos", rotulo: "Serviços", Icone: Wrench },
    b.ia && { href: "/admin/ia", rotulo: "IA e FAQ", Icone: Bot },
    { href: "/admin/recursos", rotulo: "Recursos do site", Icone: ToggleRight },
    { href: "/admin/equipe", rotulo: "Equipe", Icone: Users, tambem: ["/admin/profissionais"] },
    { href: "/admin/configuracoes", rotulo: "Configurações", Icone: Settings },
  ];

  return (
    <>
      <button type="button" aria-label="Abrir menu" onClick={() => setAberta(true)}
        className="fixed left-3 top-2.5 z-40 flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-foreground lg:hidden">
        <Menu size={18} aria-hidden />
      </button>
      {aberta ? <div aria-hidden onClick={() => setAberta(false)} className="fixed inset-0 z-40 bg-black/50 lg:hidden" /> : null}
      <aside className={cn("fixed inset-y-0 left-0 z-50 flex h-full w-60 shrink-0 flex-col bg-[#0d0d0d] transition-transform lg:static lg:translate-x-0", aberta ? "translate-x-0" : "-translate-x-full")}>
        <button type="button" aria-label="Fechar menu" onClick={() => setAberta(false)} className="absolute right-3 top-5 p-2 text-white/60 lg:hidden">
          <X size={18} aria-hidden />
        </button>
        <Link href="/admin" className="flex items-center gap-3 px-5 py-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={MARCA.foto} alt="" className="h-10 w-10 rounded-full object-cover" />
          <span className="min-w-0 pr-5">
            <span className="block truncate font-display text-lg font-bold text-white">{MARCA.empresa}</span>
            <span className="block text-[13px] text-white/60">Admin</span>
          </span>
        </Link>
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
          {itens.map((item) => {
            if (!item) return null;
            const { href, rotulo, Icone, tambem = [], aviso = 0 } = item;
            const ativo = href === "/admin"
              ? caminho === href
              : [href, ...tambem].some((p) => caminho === p || caminho.startsWith(`${p}/`));
            return (
              <Link key={href} href={href} onClick={() => setAberta(false)} aria-current={ativo ? "page" : undefined}
                className={cn("flex min-h-11 items-center gap-3 rounded-xl px-3 text-[15px] font-medium", ativo ? "text-white" : "text-white/65 hover:bg-white/5 hover:text-white")}
                style={ativo ? { background: MARCA.cor } : undefined}>
                <Icone size={18} strokeWidth={1.75} aria-hidden />
                <span className="flex-1">{rotulo}</span>
                {aviso > 0 ? <span className="rounded-full bg-red-500 px-2 text-xs font-bold text-white">{aviso}</span> : null}
              </Link>
            );
          })}
        </nav>
        <button type="button" onClick={() => signOut({ callbackUrl: "/login" })} className="m-3 flex min-h-11 items-center gap-3 px-3 text-[15px] text-white/65 hover:text-white">
          <LogOut size={18} aria-hidden /> Sair
        </button>
      </aside>
    </>
  );
}
