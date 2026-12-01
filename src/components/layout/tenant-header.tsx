"use client";

import { PanelThemeToggle } from "@/components/layout/panel-theme-toggle";
import { BuscaPainel } from "@/components/tenant/busca-painel";
import { EVENTO_MENU_MOBILE } from "@/components/layout/tenant-sidebar";
import { cn } from "@/lib/cn";
import { selecionarUnidade } from "@/lib/selecionar-unidade-client";
import { resolveTenantHref } from "@/lib/tenant-href";
import type { TemaPanel } from "@/lib/panel-theme";
import { getUserInitials } from "@/lib/user-display";
import { Building2, Check, Menu } from "lucide-react";
import Link from "next/link";
import { signOut } from "next-auth/react";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type SVGProps,
} from "react";

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-luz-servico/40 focus-visible:ring-offset-2 focus-visible:ring-offset-surface";

function focusMenuItem(items: HTMLElement[], index: number) {
  const target = items[index];
  if (!target) return;
  target.focus();
}

function getMenuItems(menu: HTMLElement | null): HTMLElement[] {
  if (!menu) return [];
  return Array.from(
    menu.querySelectorAll<HTMLElement>('[role="menuitem"]:not([disabled])'),
  );
}

const PANEL_HEADER_STYLE = {
  "--color-text-danger": "#E53E3E",
  "--border-radius-lg": "var(--radius-card)",
} as CSSProperties;

type UnidadeItem = {
  id: string;
  nome: string;
  nicho: string;
  subdominio: string | null;
  principal: boolean;
  cidade: string | null;
};

type TenantHeaderProps = {
  basePath: string;
  tenantSlug: string;
  temaPanel: TemaPanel;
  userNome: string;
  userEmail: string;
  userImage?: string | null;
  planoNome: string;
  publicPageUrl: string;
  unidades?: UnidadeItem[];
  unidadeAtiva?: UnidadeItem | null;
  /** Nome do negócio no topo (mobile, ao lado do ☰). */
  negocioNome: string;
};

const NICHO_LABELS: Record<string, string> = {
  BARBEARIA: "Barbearia",
  ACADEMIA: "Academia",
  PETSHOP: "Pet shop",
  ESTETICA: "Estética",
};

function IconChevronDown(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      {...props}
    >
      <path d="M6 9l6 6l6 -6" />
    </svg>
  );
}

function IconSettings(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      {...props}
    >
      <path d="M10.325 4.317c.426 -1.756 2.924 -1.756 3.35 0a1.724 1.724 0 0 0 2.573 1.066c1.543 -.94 3.31 .826 2.37 2.37a1.724 1.724 0 0 0 1.065 2.572c1.756 .426 1.756 2.924 0 3.35a1.724 1.724 0 0 0 -1.066 2.573c.94 1.543 -.826 3.31 -2.37 2.37a1.724 1.724 0 0 0 -2.572 1.065c-.426 1.756 -2.924 1.756 -3.35 0a1.724 1.724 0 0 0 -2.573 -1.066c-1.543 .94 -3.31 -.826 -2.37 -2.37a1.724 1.724 0 0 0 -1.065 -2.572c-1.756 -.426 -1.756 -2.924 0 -3.35a1.724 1.724 0 0 0 1.066 -2.573c-.94 -1.543 .826 -3.31 2.37 -2.37c1 .608 2.296 .07 2.572 -1.065" />
      <path d="M9 12a3 3 0 1 0 6 0a3 3 0 0 0 -6 0" />
    </svg>
  );
}

function IconExternalLink(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      {...props}
    >
      <path d="M12 6h-6a2 2 0 0 0 -2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-6" />
      <path d="M11 13l9 -9" />
      <path d="M15 4h5v5" />
    </svg>
  );
}

function IconLogout(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      {...props}
    >
      <path d="M14 8v-2a2 2 0 0 0 -2 -2h-7a2 2 0 0 0 -2 2v12a2 2 0 0 0 2 2h7a2 2 0 0 0 2 -2v-2" />
      <path d="M9 12h12l-3 -3" />
      <path d="M18 15l3 -3" />
    </svg>
  );
}

function UserAvatar({
  name,
  imageUrl,
  size,
}: {
  name: string;
  imageUrl?: string | null;
  size: 36 | 48;
}) {
  const dimension = size === 36 ? "h-9 w-9" : "h-12 w-12";
  const textSize = size === 36 ? "text-[13px]" : "text-sm";

  if (imageUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={imageUrl}
        alt=""
        className={cn(dimension, "shrink-0 rounded-full object-cover")}
      />
    );
  }

  return (
    <span
      className={cn(
        dimension,
        "inline-flex shrink-0 items-center justify-center rounded-full font-semibold",
        textSize,
      )}
      style={{
        background: "color-mix(in srgb, var(--color-accent, #D4A04E) 20%, transparent)",
        border: "1px solid color-mix(in srgb, var(--color-accent, #D4A04E) 40%, transparent)",
        color: "var(--color-accent, #D4A04E)",
      }}
      aria-hidden
    >
      {getUserInitials(name)}
    </span>
  );
}

function UnidadeSeletor({
  unidades,
  unidadeAtiva,
  tenantSlug,
}: {
  unidades: UnidadeItem[];
  unidadeAtiva: UnidadeItem | null;
  basePath: string;
  tenantSlug: string;
}) {
  const [open, setOpen] = useState(false);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  const unidadesDoEndereco = unidades.filter(
    (unidade) => !unidade.subdominio || unidade.subdominio === tenantSlug,
  );

  const porNicho = unidadesDoEndereco.reduce<Record<string, UnidadeItem[]>>(
    (acc, u) => {
      if (!acc[u.nicho]) acc[u.nicho] = [];
      acc[u.nicho].push(u);
      return acc;
    },
    {},
  );

  function closeMenu(returnFocus = false) {
    setOpen(false);
    if (returnFocus) {
      requestAnimationFrame(() => triggerRef.current?.focus());
    }
  }

  useEffect(() => {
    if (!open) return;
    const handler = (e: globalThis.MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        closeMenu();
      }
    };
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeMenu(true);
      }
    };
    document.addEventListener("mousedown", handler);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", handler);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const items = getMenuItems(menuRef.current);
    const selectedIndex = items.findIndex(
      (item) => item.getAttribute("aria-current") === "true",
    );
    focusMenuItem(items, selectedIndex >= 0 ? selectedIndex : 0);
  }, [open]);

  async function handleUnidadeClick(
    event: MouseEvent<HTMLElement>,
    unidade: UnidadeItem,
  ) {
    if (unidade.id === unidadeAtiva?.id) {
      closeMenu();
      return;
    }

    event.preventDefault();
    setLoadingId(unidade.id);
    const ok = await selecionarUnidade(unidade.id);
    if (ok) {
      window.location.reload();
    } else {
      setLoadingId(null);
    }
  }

  function handleMenuKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    const items = getMenuItems(menuRef.current);
    if (items.length === 0) return;

    const currentIndex = items.indexOf(document.activeElement as HTMLElement);

    if (event.key === "ArrowDown") {
      event.preventDefault();
      focusMenuItem(items, currentIndex < 0 ? 0 : (currentIndex + 1) % items.length);
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      focusMenuItem(
        items,
        currentIndex < 0
          ? items.length - 1
          : (currentIndex - 1 + items.length) % items.length,
      );
      return;
    }

    if (event.key === "Home") {
      event.preventDefault();
      focusMenuItem(items, 0);
      return;
    }

    if (event.key === "End") {
      event.preventDefault();
      focusMenuItem(items, items.length - 1);
    }
  }

  const itemClassName = cn(
    "flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm transition-colors",
    FOCUS_RING,
  );

  return (
    <div ref={ref} className="relative ml-4">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "flex items-center gap-2 rounded-xl px-3 py-2 text-sm transition-colors hover:bg-concreto/[0.06]",
          FOCUS_RING,
        )}
        style={{ color: "var(--color-text-primary)" }}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-controls={menuId}
      >
        <Building2
          className="shrink-0 opacity-60"
          style={{ width: 16, height: 16 }}
        />
        <span className="max-w-[160px] truncate font-semibold">
          {unidadeAtiva?.nome ?? "Selecionar unidade"}
        </span>
        {unidadeAtiva && (
          <span
            className="hidden rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide sm:inline"
            style={{
              background: "color-mix(in srgb, var(--foreground) 8%, transparent)",
              color: "var(--aco)",
            }}
          >
            {NICHO_LABELS[unidadeAtiva.nicho] ?? unidadeAtiva.nicho}
          </span>
        )}
        <IconChevronDown
          className="shrink-0 opacity-50"
          style={{
            width: 12,
            height: 12,
            transform: open ? "rotate(180deg)" : "rotate(0deg)",
            transition: "transform 200ms ease",
          }}
        />
      </button>

      {open && (
        <div
          ref={menuRef}
          id={menuId}
          role="menu"
          aria-label="Selecionar unidade"
          onKeyDown={handleMenuKeyDown}
          className="absolute left-0 z-[100] min-w-[260px] overflow-hidden"
          style={{
            top: "calc(100% + 8px)",
            background: "var(--surface)",
            border: "1px solid var(--color-border-secondary)",
            borderRadius: "var(--border-radius-lg)",
            boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
          }}
        >
          <div className="p-1.5">
            {Object.entries(porNicho).map(([nichoKey, items]) => (
              <div key={nichoKey} role="group" aria-label={NICHO_LABELS[nichoKey] ?? nichoKey}>
                <p
                  className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-widest"
                  style={{ color: "var(--color-text-tertiary)" }}
                >
                  {NICHO_LABELS[nichoKey] ?? nichoKey}
                </p>
                {items.map((unidade) => {
                  const isAtiva = unidade.id === unidadeAtiva?.id;
                  const style = {
                    color: isAtiva
                      ? "var(--color-accent)"
                      : "var(--color-text-primary)",
                    background: isAtiva
                      ? "color-mix(in srgb, var(--color-accent) 10%, transparent)"
                      : "transparent",
                    opacity: loadingId === unidade.id ? 0.6 : 1,
                  };

                  const content = (
                    <>
                      <div className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{unidade.nome}</span>
                        {unidade.cidade ? (
                          <span
                            className="block truncate text-xs"
                            style={{ color: "var(--color-text-tertiary)" }}
                          >
                            {unidade.cidade}
                          </span>
                        ) : null}
                      </div>
                      {isAtiva ? (
                        <Check className="h-4 w-4 shrink-0" style={{ color: "var(--color-accent)" }} />
                      ) : null}
                      {unidade.principal ? (
                        <span
                          className="rounded-full px-1.5 py-0.5 text-[9px] font-semibold uppercase"
                          style={{
                            background: "color-mix(in srgb, var(--color-accent) 15%, transparent)",
                            color: "var(--color-accent)",
                          }}
                        >
                          Principal
                        </span>
                      ) : null}
                    </>
                  );

                  return (
                    <button
                      key={unidade.id}
                      type="button"
                      role="menuitem"
                      aria-current={isAtiva ? "true" : undefined}
                      disabled={loadingId !== null}
                      onClick={(e) => handleUnidadeClick(e, unidade)}
                      className={itemClassName}
                      style={style}
                      onMouseEnter={(e) => {
                        if (!isAtiva) {
                          e.currentTarget.style.background = "var(--color-background-secondary)";
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (!isAtiva) {
                          e.currentTarget.style.background = "transparent";
                        }
                      }}
                    >
                      {content}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function DropdownMenuItem({
  href,
  onClick,
  icon,
  label,
  danger = false,
  external = false,
}: {
  href?: string;
  onClick?: () => void;
  icon: ReactNode;
  label: string;
  danger?: boolean;
  external?: boolean;
}) {
  const className = cn(
    "flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm transition-colors",
    FOCUS_RING,
  );

  const style = danger
    ? { color: "var(--color-text-danger)" }
    : { color: "var(--color-text-primary)" };

  const content = (
    <>
      <span className="shrink-0">{icon}</span>
      <span className="font-normal">{label}</span>
    </>
  );

  const hoverHandlers = {
    onMouseEnter: (event: MouseEvent<HTMLElement>) => {
      event.currentTarget.style.background = danger
        ? "rgba(229, 62, 62, 0.06)"
        : "var(--color-background-secondary)";
    },
    onMouseLeave: (event: MouseEvent<HTMLElement>) => {
      event.currentTarget.style.background = "transparent";
    },
  };

  if (href) {
    return (
      <Link
        href={href}
        role="menuitem"
        target={external ? "_blank" : undefined}
        rel={external ? "noopener noreferrer" : undefined}
        onClick={onClick}
        className={className}
        style={style}
        {...hoverHandlers}
      >
        {content}
      </Link>
    );
  }

  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className={className}
      style={style}
      {...hoverHandlers}
    >
      {content}
    </button>
  );
}

export function TenantHeader({
  basePath,
  tenantSlug,
  temaPanel,
  userNome,
  userEmail,
  userImage,
  planoNome,
  publicPageUrl,
  unidades,
  unidadeAtiva,
  negocioNome,
}: TenantHeaderProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  function closeDropdown(returnFocus = false) {
    setDropdownOpen(false);
    if (returnFocus) {
      requestAnimationFrame(() => triggerRef.current?.focus());
    }
  }

  useEffect(() => {
    if (!dropdownOpen) {
      return;
    }

    const handleClickOutside = (event: globalThis.MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        closeDropdown();
      }
    };

    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeDropdown(true);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [dropdownOpen]);

  useEffect(() => {
    if (!dropdownOpen) return;
    const items = getMenuItems(menuRef.current);
    focusMenuItem(items, 0);
  }, [dropdownOpen]);

  function handleMenuKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    const items = getMenuItems(menuRef.current);
    if (items.length === 0) return;

    const currentIndex = items.indexOf(document.activeElement as HTMLElement);

    if (event.key === "ArrowDown") {
      event.preventDefault();
      focusMenuItem(items, currentIndex < 0 ? 0 : (currentIndex + 1) % items.length);
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      focusMenuItem(
        items,
        currentIndex < 0
          ? items.length - 1
          : (currentIndex - 1 + items.length) % items.length,
      );
      return;
    }

    if (event.key === "Home") {
      event.preventDefault();
      focusMenuItem(items, 0);
      return;
    }

    if (event.key === "End") {
      event.preventDefault();
      focusMenuItem(items, items.length - 1);
    }
  }

  const configuracoesHref = resolveTenantHref(basePath, "/configuracoes");
  const temVariasUnidades = Boolean(
    unidades &&
      unidades.filter((u) => !u.subdominio || u.subdominio === tenantSlug).length > 1,
  );

  return (
    <header
      className="z-20 shrink-0 border-b border-mineral/10 bg-background"
      style={PANEL_HEADER_STYLE}
    >
      <div className="flex h-14 items-center justify-between gap-1 px-4 sm:px-6">
        <div className="flex min-w-0 items-center">
          <button
            type="button"
            data-tour="menu-mobile"
            onClick={() => window.dispatchEvent(new Event(EVENTO_MENU_MOBILE))}
            className={cn(
              "-ml-1.5 mr-1 flex size-10 shrink-0 items-center justify-center rounded-xl transition-colors hover:bg-concreto/[0.06] active:bg-concreto/[0.1] lg:hidden",
              FOCUS_RING,
            )}
            style={{ color: "var(--color-text-primary)" }}
            aria-label="Abrir menu"
          >
            <Menu className="size-[22px]" strokeWidth={2} aria-hidden />
          </button>
          {!temVariasUnidades ? (
            <span
              className="min-w-0 truncate font-display text-[16px] font-semibold lg:hidden"
              style={{ color: "var(--color-text-primary)" }}
            >
              {negocioNome}
            </span>
          ) : null}
          {temVariasUnidades && unidades ? (
            <UnidadeSeletor
              unidades={unidades}
              unidadeAtiva={unidadeAtiva ?? null}
              basePath={basePath}
              tenantSlug={tenantSlug}
            />
          ) : null}
        </div>

        <div className="flex items-center gap-1">
          <BuscaPainel tenantSlug={tenantSlug} basePath={basePath} />
          <PanelThemeToggle tenantSlug={tenantSlug} temaPanel={temaPanel} />
          <div ref={containerRef} className="relative">
          <button
            ref={triggerRef}
            type="button"
            onClick={() => setDropdownOpen((open) => !open)}
            className={cn(
              "flex cursor-pointer items-center gap-2.5 rounded-3xl px-3 py-1.5 transition-colors duration-200 hover:bg-concreto/[0.06]",
              FOCUS_RING,
            )}
            aria-expanded={dropdownOpen}
            aria-haspopup="menu"
            aria-controls={menuId}
          >
            <UserAvatar name={userNome} imageUrl={userImage} size={36} />
            <span
              className="hidden max-w-[140px] truncate text-[13px] font-medium md:inline"
              style={{ color: "var(--color-text-primary)" }}
            >
              {userNome}
            </span>
            <IconChevronDown
              className="shrink-0 text-muted"
              style={{
                width: 14,
                height: 14,
                transform: dropdownOpen ? "rotate(180deg)" : "rotate(0deg)",
                transition: "transform 200ms ease",
              }}
            />
          </button>

          {dropdownOpen ? (
            <div
              ref={menuRef}
              id={menuId}
              role="menu"
              aria-label="Menu da conta"
              onKeyDown={handleMenuKeyDown}
              className="absolute right-0 z-[100] overflow-hidden"
              style={{
                top: "calc(100% + 8px)",
                minWidth: 220,
                background: "var(--surface)",
                border: "1px solid var(--color-border-secondary)",
                borderRadius: "var(--border-radius-lg)",
                boxShadow:
                  "0 8px 24px rgba(0,0,0,0.12), 0 2px 8px rgba(0,0,0,0.08)",
              }}
            >
              <div
                className="border-b px-4 py-4"
                style={{ borderColor: "var(--color-border-secondary)" }}
              >
                <div className="flex items-center gap-3">
                  <UserAvatar name={userNome} imageUrl={userImage} size={48} />
                  <div className="min-w-0">
                    <p
                      className="truncate text-[15px] font-semibold"
                      style={{ color: "var(--color-text-primary)" }}
                    >
                      {userNome}
                    </p>
                    <p className="truncate text-[13px] font-normal text-muted">
                      {userEmail}
                    </p>
                    <span
                      className="mt-2 inline-block rounded-full px-2 py-0.5 text-[11px] font-medium uppercase tracking-[0.05em]"
                      style={{
                        background:
                          "color-mix(in srgb, var(--color-accent, #D4A04E) 15%, transparent)",
                        color: "var(--color-accent, #D4A04E)",
                      }}
                    >
                      {planoNome}
                    </span>
                  </div>
                </div>
              </div>

              <div className="p-1.5">
                <DropdownMenuItem
                  href={configuracoesHref}
                  icon={
                    <IconSettings
                      style={{ width: 16, height: 16 }}
                      className="text-muted"
                    />
                  }
                  label="Configurações"
                  onClick={() => closeDropdown()}
                />
                <DropdownMenuItem
                  href={`${configuracoesHref}?tab=plano`}
                  icon={
                    <IconSettings
                      style={{ width: 16, height: 16 }}
                      className="text-muted"
                    />
                  }
                  label="Meu plano"
                  onClick={() => closeDropdown()}
                />
                <DropdownMenuItem
                  href={publicPageUrl}
                  external
                  icon={
                    <IconExternalLink
                      style={{ width: 16, height: 16 }}
                      className="text-muted"
                    />
                  }
                  label="Ver página pública"
                  onClick={() => closeDropdown()}
                />

                <div
                  className="my-1"
                  style={{
                    height: 1,
                    background: "var(--color-border-secondary)",
                    marginInline: 4,
                  }}
                />

                <DropdownMenuItem
                  icon={
                    <IconLogout
                      style={{
                        width: 16,
                        height: 16,
                        color: "var(--color-text-danger)",
                      }}
                    />
                  }
                  label="Sair"
                  danger
                  onClick={() => {
                    closeDropdown();
                    signOut({
                      callbackUrl: resolveTenantHref(basePath, "/login"),
                    });
                  }}
                />
              </div>
            </div>
          ) : null}
          </div>
        </div>
      </div>
    </header>
  );
}
