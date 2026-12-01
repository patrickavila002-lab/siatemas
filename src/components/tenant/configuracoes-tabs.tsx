"use client";

import {
  Children,
  cloneElement,
  useState,
  isValidElement,
  type CSSProperties,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  type SVGProps,
} from "react";

import type { ConfiguracaoAba } from "@/lib/configuracoes-grupos";

export type { ConfiguracaoAba };

export function configuracoesTabId(aba: ConfiguracaoAba) {
  return `configuracoes-tab-${aba}`;
}

export function configuracoesPanelId(aba: ConfiguracaoAba) {
  return `configuracoes-panel-${aba}`;
}

export const CONFIGURACOES_FIELD_GROUP_STYLE = {
  "--color-background-secondary-hover":
    "color-mix(in srgb, var(--color-text-primary) 4%, var(--color-background-secondary))",
  "--border-radius-lg": "var(--radius-card)",
} as CSSProperties;

const CONFIGURACOES_TABS = [
  { id: "atendo" as const, label: "Quando eu atendo", icon: IconClock },
  { id: "vendo" as const, label: "O que eu vendo", icon: IconBuildingStore },
  { id: "custa" as const, label: "Quanto custa manter", icon: IconCreditCard },
  { id: "acha" as const, label: "Como o cliente me acha", icon: IconBrandWhatsapp },
  { id: "conta" as const, label: "Minha conta", icon: IconUser },
];

function IconGrid(props: SVGProps<SVGSVGElement>) {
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
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
    </svg>
  );
}

function IconHelp(props: SVGProps<SVGSVGElement>) {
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
      <circle cx="12" cy="12" r="9" />
      <path d="M12 17h.01" />
      <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
    </svg>
  );
}

function IconBuildingStore(props: SVGProps<SVGSVGElement>) {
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
      <path d="M3 21h18" />
      <path d="M5 21v-14l8-4v18" />
      <path d="M19 21v-10l-6-4" />
      <path d="M9 9v0" />
      <path d="M9 12v0" />
      <path d="M9 15v0" />
      <path d="M9 18v0" />
    </svg>
  );
}

function IconClock(props: SVGProps<SVGSVGElement>) {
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
      <path d="M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0" />
      <path d="M12 7v5l3 3" />
    </svg>
  );
}

function IconBrandWhatsapp(props: SVGProps<SVGSVGElement>) {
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
      <path d="M3 21l1.65 -3.8a9 9 0 1 1 3.4 2.9l-5.05 .9" />
      <path d="M9 10a.5 .5 0 0 0 1 0v-1a.5 .5 0 0 0 -1 0v1a5 5 0 0 0 5 5h1a.5 .5 0 0 0 0 -1h-1a.5 .5 0 0 0 0 1" />
    </svg>
  );
}

function IconCreditCard(props: SVGProps<SVGSVGElement>) {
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
      <path d="M3 5m0 3a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v8a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3z" />
      <path d="M3 10h18" />
      <path d="M7 15h.01" />
      <path d="M11 15h2" />
    </svg>
  );
}

function IconClipboard(props: SVGProps<SVGSVGElement>) {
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
      <rect x="8" y="4" width="8" height="4" rx="1" />
      <path d="M8 6H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-2" />
    </svg>
  );
}

function IconFileText(props: SVGProps<SVGSVGElement>) {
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
      <path d="M14 3v4a1 1 0 0 0 1 1h4" />
      <path d="M17 21H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7l5 5v11a2 2 0 0 1-2 2z" />
      <path d="M9 13h6" />
      <path d="M9 17h6" />
    </svg>
  );
}

function IconUser(props: SVGProps<SVGSVGElement>) {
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
      <path d="M8 7a4 4 0 1 0 8 0a4 4 0 0 0 -8 0" />
      <path d="M6 21v-2a4 4 0 0 1 4 -4h4a4 4 0 0 1 4 4v2" />
    </svg>
  );
}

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

export type FieldGroupAccordionProps = {
  id: string;
  title: string;
  badge?: ReactNode;
  headerAction?: ReactNode;
  children: ReactNode;
  isFirst?: boolean;
  isLast?: boolean;
  isOpen?: boolean;
  onToggle?: () => void;
};

export function FieldGroupAccordion({
  id,
  title,
  badge,
  headerAction,
  children,
  isFirst = false,
  isLast = false,
  isOpen = false,
  onToggle = () => {},
}: FieldGroupAccordionProps) {
  const headerId = `configuracoes-field-group-header-${id}`;
  const panelId = `configuracoes-field-group-panel-${id}`;
  const radius = "var(--border-radius-lg)";

  return (
    <div>
      <div
        className="flex w-full items-center border-b transition-[background] duration-150 ease-in-out"
        style={{
          height: 48,
          paddingInline: 16,
          gap: 8,
          background: "var(--color-background-secondary)",
          borderBottom: "1px solid var(--color-border-secondary)",
          borderTopLeftRadius: isFirst ? radius : 0,
          borderTopRightRadius: isFirst ? radius : 0,
          borderBottomLeftRadius: isLast && !isOpen ? radius : 0,
          borderBottomRightRadius: isLast && !isOpen ? radius : 0,
        }}
        onMouseEnter={(event) => {
          event.currentTarget.style.background =
            "var(--color-background-secondary-hover)";
        }}
        onMouseLeave={(event) => {
          event.currentTarget.style.background = "var(--color-background-secondary)";
        }}
      >
        <button
          id={headerId}
          type="button"
          aria-expanded={isOpen}
          aria-controls={panelId}
          onClick={onToggle}
          className="flex min-h-12 min-w-0 flex-1 cursor-pointer items-center justify-between gap-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-luz-servico/40 focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
        >
          <span className="flex min-w-0 items-center gap-2">
            <span
              className="text-sm font-semibold"
              style={{ color: "var(--color-text-primary)" }}
            >
              {title}
            </span>
            {badge}
          </span>
          <IconChevronDown
            className="shrink-0"
            style={{
              width: 18,
              height: 18,
              color: "var(--color-text-secondary)",
              transform: isOpen ? "rotate(180deg)" : "rotate(0deg)",
              transition: "transform 300ms ease",
            }}
          />
        </button>
        {headerAction ? (
          <div className="flex shrink-0 items-center">{headerAction}</div>
        ) : null}
      </div>

      <div
        id={panelId}
        role="region"
        aria-labelledby={headerId}
        inert={!isOpen ? true : undefined}
        className="overflow-hidden"
        style={{
          maxHeight: isOpen ? "none" : 0,
          opacity: isOpen ? 1 : 0,
          pointerEvents: isOpen ? "auto" : "none",
          padding: isOpen ? "16px 16px 24px" : "0 16px",
          borderBottomLeftRadius: isLast && isOpen ? radius : 0,
          borderBottomRightRadius: isLast && isOpen ? radius : 0,
          transition: "max-height 300ms ease, opacity 300ms ease",
        }}
      >
        {children}
      </div>
    </div>
  );
}

type FieldGroupListProps = {
  children: ReactNode;
  openId?: string | null;
  onToggle?: (id: string) => void;
};

export function FieldGroupList({
  children,
  onToggle,
}: FieldGroupListProps) {
  // Tudo abre aberto (nada de sanfona fechada escondendo o ajuste); o dono
  // fecha o que quiser.
  const [fechados, setFechados] = useState<Set<string>>(() => new Set());
  const content =
    onToggle !== undefined
      ? Children.map(children, (child) => {
          // Só acordeões recebem isOpen/onToggle (rodapés e divs passam direto).
          if (!isValidElement<FieldGroupAccordionProps>(child) || typeof child.type === "string") {
            return child;
          }

          const accordionId = child.props.id;

          return cloneElement(child as ReactElement<FieldGroupAccordionProps>, {
            isOpen: !fechados.has(accordionId),
            onToggle: () =>
              setFechados((atual) => {
                const novo = new Set(atual);
                if (novo.has(accordionId)) novo.delete(accordionId);
                else novo.add(accordionId);
                return novo;
              }),
          });
        })
      : children;

  return (
    <div
      className="overflow-hidden"
      style={{
        border: "1px solid var(--border)",
        borderRadius: "12px",
        background: "var(--surface)",
      }}
    >
      {content}
    </div>
  );
}

type ConfiguracoesTabsProps = {
  abaAtiva: ConfiguracaoAba;
  onChange: (aba: ConfiguracaoAba) => void;
};

export function ConfiguracoesTabs({ abaAtiva, onChange }: ConfiguracoesTabsProps) {
  const tabs = CONFIGURACOES_TABS;
  function focusTab(aba: ConfiguracaoAba) {
    document.getElementById(configuracoesTabId(aba))?.focus();
  }

  function selectTab(index: number) {
    const aba = tabs[index];
    if (!aba) return;
    onChange(aba.id);
    requestAnimationFrame(() => focusTab(aba.id));
  }

  function handleTabListKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const currentIndex = tabs.findIndex((tab) => tab.id === abaAtiva);
    if (currentIndex < 0) return;

    const lastIndex = tabs.length - 1;

    switch (event.key) {
      case "ArrowRight":
        event.preventDefault();
        selectTab(currentIndex === lastIndex ? 0 : currentIndex + 1);
        break;
      case "ArrowLeft":
        event.preventDefault();
        selectTab(currentIndex === 0 ? lastIndex : currentIndex - 1);
        break;
      case "Home":
        event.preventDefault();
        selectTab(0);
        break;
      case "End":
        event.preventDefault();
        selectTab(lastIndex);
        break;
      default:
        break;
    }
  }

  return (
    <div
      role="tablist"
      aria-label="Abas de configurações"
      className="painel-abas painel-abas--quebra"
      onKeyDown={handleTabListKeyDown}
    >
      {tabs.map((aba) => {
        const Icon = aba.icon;
        const selected = abaAtiva === aba.id;

        return (
          <button
            type="button"
            key={aba.id}
            className="painel-aba"
            id={configuracoesTabId(aba.id)}
            role="tab"
            aria-selected={selected}
            aria-controls={configuracoesPanelId(aba.id)}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(aba.id)}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                onChange(aba.id);
              }
            }}
          >
            <span className="inline-flex items-center gap-2">
              <Icon className="h-4 w-4 shrink-0" aria-hidden />
              {aba.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
