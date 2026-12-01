"use client";

import { cn } from "@/lib/cn";
import { MODULOS_FIXOS } from "@/lib/modulos-unidade";
import { isNichoPetshop } from "@/lib/nicho";
import {
  ocultaProfissionaisSidebar,
  vocabDe,
} from "@/lib/nicho-vocabulario";
import { iconeAtendimentoDoNicho } from "@/lib/segment-assets";
import { resolveTenantHref } from "@/lib/tenant-href";
import {
  BedDouble,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Dog,
  ExternalLink,
  Globe,
  LayoutDashboard,
  type LucideIcon,
  MessageCircle,
  PawPrint,
  QrCode,
  Repeat,
  Settings,
  ShoppingBag,
  Smartphone,
  Star,
  Target,
  UserRound,
  Users,
  Wallet,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--concreto)]";

type SidebarItem = {
  subpath: string;
  label: string;
  icone?: LucideIcon;
  exact?: boolean;
  externo?: boolean;
};

type SidebarGrupo = {
  id: string;
  /** Título do grupo (11px, maiúsculas). */
  rotulo: string;
  itens: SidebarItem[];
};

/** Ícone de linha por destino. */
const ICONE_POR_SUBPATH: Record<string, LucideIcon> = {
  "/painel": LayoutDashboard,
  "/agenda": CalendarDays,
  "/clientes": Users,
  "/profissionais": UserRound,
  "/pets": PawPrint,
  "/passeios": Dog,
  "/hospedagem": BedDouble,
  "/catalogo": ShoppingBag,
  "/clube": Repeat,
  "/financeiro": Wallet,
  "/metas": Target,
  "/avaliacoes": Star,
  "/meu-site": Globe,
  "/divulgar": QrCode,
  "/aplicativo": Smartphone,
};

function IconeItem({ item, className }: { item: SidebarItem; className?: string }) {
  const Icone = item.icone ?? ICONE_POR_SUBPATH[item.subpath] ?? ClipboardList;
  return <Icone className={className} strokeWidth={1.9} aria-hidden />;
}

/**
 * Menu em 3 grupos (Dia a dia, Negócio, Divulgar). Com módulos, só aparece
 * o que está ligado; `ativos` null = conta sem o mecanismo (tudo ligado).
 * Dashboard, Configurações e Suporte ficam fora dos grupos.
 */
function buildGrupos(
  ativos: readonly string[] | null,
  nicho?: string | null,
  subSegmento?: string | null,
): SidebarGrupo[] {
  const v = vocabDe(nicho, subSegmento);
  const pet = isNichoPetshop(nicho);
  const barbearia = !pet && nicho !== "ESTETICA";
  const set = ativos ? new Set([...ativos, ...MODULOS_FIXOS]) : null;
  const ligado = (id: string) => !set || set.has(id);
  const so = (cond: boolean, item: SidebarItem) => (cond ? [item] : []);

  // Dog walker chama atendimento de "Passeios": vira "Atendimentos" pra não
  // confundir com o módulo Passeios em grupo.
  const rotuloAtendimentos =
    ligado("passeios") && pet && v.menuAtendimentos === "Passeios"
      ? "Atendimentos"
      : v.menuAtendimentos;

  const diaADia: SidebarItem[] = [
    ...so(ligado("agenda"), { subpath: "/agenda", label: v.menuAgenda }),
    ...so(ligado("atendimentos"), {
      subpath: "/atendimentos",
      label: rotuloAtendimentos,
      icone: iconeAtendimentoDoNicho(nicho),
    }),
    ...so(ligado(pet ? "tutores" : "clientes"), { subpath: "/clientes", label: v.clientes }),
    ...so(pet && ligado("pets"), { subpath: "/pets", label: "Pets" }),
    ...so(pet && Boolean(set?.has("passeios")), {
      subpath: "/passeios",
      label: "Passeios em grupo",
    }),
    ...so(pet && Boolean(set?.has("hospedagem")), {
      subpath: "/hospedagem",
      label: "Hospedagem",
    }),
  ];

  const negocio: SidebarItem[] = [
    { subpath: "/catalogo", label: "Serviços" },
    ...so(ligado(barbearia ? "planos" : "pacotes"), {
      subpath: "/clube",
      label: "Clube",
    }),
    ...so(ligado("equipe") && !ocultaProfissionaisSidebar(subSegmento), {
      subpath: "/profissionais",
      label: "Equipe",
    }),
    ...so(barbearia || ligado("financeiro"), { subpath: "/financeiro", label: "Financeiro" }),
    { subpath: "/metas", label: "Metas" },
  ];

  const divulgar: SidebarItem[] = [
    { subpath: "/meu-site", label: "Meu Site", exact: true },
    { subpath: "/divulgar", label: "Link e QR code" },
    ...so(ligado("avaliacoes"), { subpath: "/avaliacoes", label: "Avaliações" }),
  ];

  return [
    { id: "dia-a-dia", rotulo: "Dia a dia", itens: diaADia },
    { id: "negocio", rotulo: "Negócio", itens: negocio },
    { id: "divulgar", rotulo: "Divulgar", itens: divulgar },
  ];
}

type TenantSidebarProps = {
  basePath: string;
  accountNome: string;
  nicho?: string | null;
  subSegmento?: string | null;
  /** null = sidebar completa (contas que não passaram pela escolha de modo). */
  modulosAtivos?: readonly string[] | null;
};

/** Âncoras do tour de primeira vez do painel (ver lib/painel-tour.ts). */
const TOUR_POR_SUBPATH: Record<string, string> = {
  "/catalogo": "nav-catalogo",
  "/profissionais": "nav-equipe",
  "/agenda": "nav-agenda",
  "/meu-site": "nav-site",
};

/**
 * Desktop: sidebar aberta por padrão; a seta recolhe pra só ícones e a
 * escolha fica no navegador. (Chave nova: a antiga guardava o padrão
 * "recolhida" de antes.)
 */
const CHAVE_SO_ICONES = "tenant-sidebar-so-icones";
const EVENTO_SO_ICONES = "plataforma-sidebar-so-icones";

function lerSoIcones() {
  try {
    return localStorage.getItem(CHAVE_SO_ICONES) === "true";
  } catch {
    return false;
  }
}

function assinarSoIcones(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(EVENTO_SO_ICONES, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(EVENTO_SO_ICONES, onChange);
  };
}

function linkClass(isActive: boolean, expandida: boolean) {
  return cn(
    "flex items-center gap-3 rounded-lg px-3 py-2.5 text-[15px] font-medium transition-colors duration-150",
    FOCUS_RING,
    !expandida && "lg:justify-center lg:px-0",
    // Ativo: fundo suave + barra de 3px na cor do nicho (sidebar escura:
    // o suave é um pouco mais forte pra aparecer).
    isActive
      ? "relative bg-[color-mix(in_srgb,var(--accent)_24%,transparent)] text-[var(--mineral)] before:absolute before:inset-y-1.5 before:left-0 before:w-[3px] before:rounded-full before:bg-[var(--accent)]"
      : "text-[color-mix(in_srgb,currentColor_80%,transparent)] hover:bg-[color-mix(in_srgb,var(--mineral)_6%,transparent)] hover:text-inherit",
  );
}

function subpathMatches(currentPath: string, targetHref: string, exact?: boolean) {
  if (exact) return currentPath === targetHref;
  return currentPath === targetHref || currentPath.startsWith(`${targetHref}/`);
}

/**
 * Itens que apontam pra uma aba do Catálogo (`/catalogo?tab=produtos`): ativos
 * na aba certa ou nas telas dela (`/catalogo/produtos/novo`).
 */
function itemAtivo(
  currentPath: string,
  tabAtual: string | null,
  targetHref: string,
  exact?: boolean,
) {
  const [path, query] = targetHref.split("?");
  // Telas de plano do clube moram em /catalogo/pacotes/...: acendem o Clube.
  const telaDoClube = currentPath.includes("/catalogo/pacotes/");
  if (path.endsWith("/clube")) return currentPath === path || telaDoClube;
  if (telaDoClube) return false;
  if (!query) return subpathMatches(currentPath, path, exact);
  const tabAlvo = new URLSearchParams(query).get("tab");
  if (currentPath === path) return (tabAtual ?? "servicos") === tabAlvo;
  return Boolean(tabAlvo) && currentPath.startsWith(`${path}/${tabAlvo}/`);
}

/** Header (botão ☰ no mobile) abre/fecha a gaveta por este evento. */
export const EVENTO_MENU_MOBILE = "plataforma-menu-mobile";

/** Suporte do menu abre o chat do painel (tenant-chat.tsx). */
export const EVENTO_ABRIR_SUPORTE = "plataforma-abrir-suporte";

export function TenantSidebar({
  basePath,
  accountNome,
  nicho,
  subSegmento,
  modulosAtivos = null,
}: TenantSidebarProps) {
  const currentPath = usePathname();
  const tabAtual = useSearchParams().get("tab");
  const [mobileOpen, setMobileOpen] = useState(false);
  const recolhida = useSyncExternalStore(assinarSoIcones, lerSoIcones, () => false);
  const fecharRef = useRef<HTMLButtonElement>(null);
  const drawerId = useId();

  useEffect(() => {
    function alternar() {
      setMobileOpen((open) => !open);
    }
    window.addEventListener(EVENTO_MENU_MOBILE, alternar);
    return () => window.removeEventListener(EVENTO_MENU_MOBILE, alternar);
  }, []);

  // Trocou de página: fecha a gaveta (ajuste no render, sem efeito).
  const rota = `${currentPath}?${tabAtual ?? ""}`;
  const [rotaAnterior, setRotaAnterior] = useState(rota);
  if (rota !== rotaAnterior) {
    setRotaAnterior(rota);
    setMobileOpen(false);
  }

  // Menu aberto no celular: some a barra fixa de ações do Dashboard
  // (globals.css), que fica no body e cobriria o fim do menu.
  useEffect(() => {
    if (mobileOpen) document.documentElement.dataset.menuAberto = "";
    else delete document.documentElement.dataset.menuAberto;
  }, [mobileOpen]);

  useEffect(() => {
    if (!mobileOpen) return;
    requestAnimationFrame(() => fecharRef.current?.focus());

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        closeMobileMenu();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  function toggleRecolhida() {
    try {
      localStorage.setItem(CHAVE_SO_ICONES, String(!recolhida));
    } catch {}
    window.dispatchEvent(new Event(EVENTO_SO_ICONES));
  }

  function closeMobileMenu() {
    setMobileOpen(false);
    requestAnimationFrame(() =>
      document.querySelector<HTMLElement>('[data-tour="menu-mobile"]')?.focus(),
    );
  }

  const expandida = !recolhida;
  const painelHref = resolveTenantHref(basePath, "/painel");
  const painelAtivo =
    currentPath === painelHref || currentPath === resolveTenantHref(basePath, "/");
  const configHref = resolveTenantHref(basePath, "/configuracoes");
  const configAtiva = currentPath === configHref;
  const grupos = buildGrupos(modulosAtivos, nicho, subSegmento);
  const siteHref = resolveTenantHref(basePath, "/");
  const inicial = accountNome.trim().charAt(0).toUpperCase() || "K";

  const painelItem: SidebarItem = { subpath: "/painel", label: "Dashboard" };


  /** Suporte abre o chat do painel: não sai do subdomínio. */
  function abrirSuporte() {
    setMobileOpen(false);
    window.dispatchEvent(new Event(EVENTO_ABRIR_SUPORTE));
  }

  return (
    <>
      {/* ───────────── Mobile: gaveta ───────────── */}
      <div
        className={cn(
          "fixed inset-0 z-50 lg:hidden",
          mobileOpen ? "pointer-events-auto" : "pointer-events-none",
        )}
        aria-hidden={!mobileOpen || undefined}
        inert={!mobileOpen || undefined}
      >
        <div
          className={cn(
            "tenant-drawer-overlay absolute inset-0 bg-black/55 backdrop-blur-[3px] transition-opacity duration-300",
            mobileOpen ? "opacity-100" : "opacity-0",
          )}
          onClick={closeMobileMenu}
          aria-hidden
        />
        <div
          id={drawerId}
          role="dialog"
          aria-modal="true"
          aria-label="Menu do painel"
          className={cn(
            "tenant-drawer absolute inset-y-0 left-0 flex w-[min(86vw,340px)] flex-col overflow-hidden rounded-r-[28px] bg-[var(--concreto)] text-[var(--mineral)]",
            "transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
            mobileOpen
              ? "translate-x-0 shadow-[0_24px_80px_rgba(0,0,0,0.45)]"
              : "-translate-x-full",
          )}
        >
          <div className="flex items-center gap-3 px-5 pb-4 pt-[max(env(safe-area-inset-top),1.25rem)]">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-[color-mix(in_srgb,var(--mineral)_10%,transparent)] text-lg font-bold">
              {inicial}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate font-display text-[17px] font-semibold leading-tight">
                {accountNome}
              </p>
              <p className="mt-0.5 text-[12px] text-[color-mix(in_srgb,var(--mineral)_55%,transparent)]">
                Painel do negócio
              </p>
            </div>
            <button
              ref={fecharRef}
              type="button"
              onClick={closeMobileMenu}
              className={cn(
                "flex size-10 shrink-0 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--mineral)_8%,transparent)] transition-colors active:bg-[color-mix(in_srgb,var(--mineral)_14%,transparent)]",
                FOCUS_RING,
              )}
              aria-label="Fechar menu"
            >
              <X className="size-5" aria-hidden />
            </button>
          </div>

          <div className="px-4 pb-3">
            <a
              href={siteHref}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                "flex h-11 items-center gap-2.5 rounded-2xl border border-[color-mix(in_srgb,var(--mineral)_12%,transparent)] px-3.5 text-[14px] font-medium transition-colors active:bg-[color-mix(in_srgb,var(--mineral)_6%,transparent)]",
                FOCUS_RING,
              )}
            >
              <Globe className="size-4" aria-hidden />
              <span className="flex-1">Ver meu site</span>
              <ExternalLink
                className="size-3.5 text-[color-mix(in_srgb,var(--mineral)_45%,transparent)]"
                aria-hidden
              />
            </a>
          </div>

          <nav
            className="flex-1 overflow-y-auto overscroll-contain px-3 pb-4"
            aria-label="Navegação do painel"
          >
            <ItemGaveta
              item={painelItem}
              href={painelHref}
              ativo={painelAtivo}
            />
            {grupos.map((grupo) =>
              grupo.itens.length > 0 ? (
                <div key={grupo.id} className="mt-5">
                  <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[color-mix(in_srgb,var(--mineral)_68%,transparent)]">
                    {grupo.rotulo}
                  </p>
                  <div className="flex flex-col gap-1">
                    {grupo.itens.map((item) => {
                      const href = resolveTenantHref(basePath, item.subpath);
                      return (
                        <ItemGaveta
                          key={`${grupo.id}-${item.subpath}`}
                          item={item}
                          href={href}
                          ativo={itemAtivo(currentPath, tabAtual, href, item.exact)}
                        />
                      );
                    })}
                  </div>
                </div>
              ) : null,
            )}
          </nav>

          <div className="border-t border-[color-mix(in_srgb,var(--mineral)_10%,transparent)] px-3 pb-[max(env(safe-area-inset-bottom),0.75rem)] pt-3">
            <div className="grid grid-cols-2 gap-2">
              <Link
                href={configHref}
                aria-current={configAtiva ? "page" : undefined}
                className={cn(
                  "flex h-12 items-center justify-center gap-2 rounded-2xl text-[14px] font-medium transition-colors",
                  configAtiva
                    ? "bg-[var(--accent)] text-[var(--accent-contrast)]"
                    : "bg-[color-mix(in_srgb,var(--mineral)_7%,transparent)] active:bg-[color-mix(in_srgb,var(--mineral)_12%,transparent)]",
                  FOCUS_RING,
                )}
              >
                <Settings className="size-[18px]" strokeWidth={1.9} aria-hidden />
                Configurações
              </Link>
              <button
                type="button"
                onClick={abrirSuporte}
                className={cn(
                  "flex h-12 items-center justify-center gap-2 rounded-2xl bg-[color-mix(in_srgb,var(--mineral)_7%,transparent)] text-[14px] font-medium transition-colors active:bg-[color-mix(in_srgb,var(--mineral)_12%,transparent)]",
                  FOCUS_RING,
                )}
              >
                <MessageCircle className="size-[18px]" strokeWidth={1.9} aria-hidden />
                Suporte
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ───────────── Desktop: sidebar ───────────── */}
      <aside
        className={cn(
          "tenant-sidebar z-50 bg-[var(--concreto)] text-[var(--mineral)] transition-all duration-200 max-lg:hidden",
          expandida
            ? "lg:w-[220px] lg:min-w-[220px] lg:max-w-[220px]"
            : "lg:w-[60px] lg:min-w-[60px] lg:max-w-[60px]",
        )}
      >
        <div
          className={cn(
            "flex items-center gap-2 border-b border-[color-mix(in_srgb,var(--mineral)_10%,transparent)] px-3 py-4",
            expandida ? "justify-between" : "flex-col justify-center",
          )}
        >
          {expandida ? (
            <Link
              href={painelHref}
              className={cn(
                "truncate font-display text-base font-semibold tracking-tight text-inherit",
                FOCUS_RING,
                "rounded-lg",
              )}
            >
              {accountNome}
            </Link>
          ) : (
            <div className="mx-auto flex h-8 w-8 items-center justify-center rounded-lg bg-[color-mix(in_srgb,var(--mineral)_10%,transparent)] text-sm font-bold text-inherit">
              {inicial}
            </div>
          )}
          <button
            type="button"
            onClick={toggleRecolhida}
            className={cn(
              "flex size-7 shrink-0 items-center justify-center rounded-full border border-[color-mix(in_srgb,var(--mineral)_12%,transparent)] text-[color-mix(in_srgb,currentColor_55%,transparent)] transition hover:bg-[color-mix(in_srgb,var(--mineral)_6%,transparent)] hover:text-inherit",
              FOCUS_RING,
            )}
            title={recolhida ? "Expandir menu" : "Recolher menu"}
            aria-label={recolhida ? "Expandir menu" : "Recolher menu"}
            aria-expanded={!recolhida}
          >
            {recolhida ? (
              <ChevronRight className="size-4" aria-hidden />
            ) : (
              <ChevronLeft className="size-4" aria-hidden />
            )}
          </button>
        </div>

        <div className="flex flex-1 flex-col px-2 py-4">
          <nav className="flex flex-col gap-1" aria-label="Navegação do painel">
            <Link
              href={painelHref}
              title={!expandida ? "Dashboard" : undefined}
              aria-current={painelAtivo ? "page" : undefined}
              className={linkClass(painelAtivo, expandida)}
            >
              <IconeItem item={painelItem} className="size-[18px] shrink-0" />
              <span className={cn("truncate", !expandida && "hidden")}>Dashboard</span>
            </Link>
            {grupos.map((grupo) => (
              grupo.itens.length === 0 ? null : (
              <div key={grupo.id} className="mt-3 flex flex-col gap-1">
                {expandida ? (
                  <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[color-mix(in_srgb,var(--mineral)_68%,transparent)]">
                    {grupo.rotulo}
                  </p>
                ) : (
                  <div
                    className="mx-2 my-1 border-t border-[color-mix(in_srgb,var(--mineral)_10%,transparent)]"
                    aria-hidden
                  />
                )}
                {grupo.itens.map((item) => {
                  const href = resolveTenantHref(basePath, item.subpath);
                  const isActive = itemAtivo(currentPath, tabAtual, href, item.exact);
                  return (
                    <Link
                      key={`${grupo.id}-${item.subpath}`}
                      href={href}
                      title={!expandida ? item.label : undefined}
                      target={item.externo ? "_blank" : undefined}
                      rel={item.externo ? "noopener noreferrer" : undefined}
                      aria-current={isActive ? "page" : undefined}
                      data-tour={TOUR_POR_SUBPATH[item.subpath]}
                      className={linkClass(isActive, expandida)}
                    >
                      <IconeItem item={item} className="size-[18px] shrink-0" />
                      <span className={cn("truncate", !expandida && "hidden")}>
                        {item.label}
                      </span>
                    </Link>
                  );
                })}
              </div>
              )
            ))}

            {expandida ? (
              <div
                className="my-2 border-t border-[color-mix(in_srgb,var(--mineral)_8%,transparent)]"
                aria-hidden
              />
            ) : null}

            <Link
              href={configHref}
              data-tour="nav-configuracoes"
              title={!expandida ? "Configurações" : undefined}
              aria-current={configAtiva ? "page" : undefined}
              className={linkClass(configAtiva, expandida)}
            >
              <Settings className="size-[18px] shrink-0" strokeWidth={1.9} aria-hidden />
              <span className={cn("truncate", !expandida && "hidden")}>Configurações</span>
            </Link>

            <button
              type="button"
              onClick={abrirSuporte}
              title={!expandida ? "Suporte" : undefined}
              className={cn(linkClass(false, expandida), "w-full text-left")}
            >
              <MessageCircle className="size-[18px] shrink-0" strokeWidth={1.9} aria-hidden />
              <span className={cn("truncate", !expandida && "hidden")}>Suporte</span>
            </button>
          </nav>
        </div>
      </aside>
    </>
  );
}

function ItemGaveta({
  item,
  href,
  ativo,
  nativo = false,
}: {
  item: SidebarItem;
  href: string;
  ativo: boolean;
  /** Link que sai do painel (outro domínio): <a> comum, sem prefetch. */
  nativo?: boolean;
}) {
  const Tag = nativo ? "a" : Link;
  return (
    <Tag
      href={href}
      target={item.externo ? "_blank" : undefined}
      rel={item.externo ? "noopener noreferrer" : undefined}
      aria-current={ativo ? "page" : undefined}
      className={cn(
        "flex h-12 items-center gap-3 rounded-2xl px-2 text-[15px] font-medium transition-colors",
        ativo
          ? "relative bg-[color-mix(in_srgb,var(--accent)_24%,transparent)] text-[var(--mineral)] before:absolute before:inset-y-2 before:left-0 before:w-[3px] before:rounded-full before:bg-[var(--accent)]"
          : "text-[color-mix(in_srgb,var(--mineral)_85%,transparent)] active:bg-[color-mix(in_srgb,var(--mineral)_7%,transparent)]",
        FOCUS_RING,
      )}
    >
      <span
        className={cn(
          "flex size-9 shrink-0 items-center justify-center rounded-xl transition-colors",
          ativo ? "" : "bg-[color-mix(in_srgb,var(--mineral)_7%,transparent)]",
        )}
      >
        <IconeItem item={item} className="size-[18px]" />
      </span>
      <span className="flex-1 truncate">{item.label}</span>
      {item.externo ? (
        <ExternalLink
          className="size-3.5 text-[color-mix(in_srgb,var(--mineral)_40%,transparent)]"
          aria-hidden
        />
      ) : null}
    </Tag>
  );
}
