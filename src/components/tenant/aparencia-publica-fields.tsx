"use client";

import { cn } from "@/lib/cn";
import {
  getAccentTextColor,
  normalizeHexColor,
  STORE_ACCENT_PRESETS,
} from "@/lib/store-accent";
import {
  TENANT_PALETAS,
  temasDoNicho,
  type PaletaSlug,
  type TemaSlug,
  type TenantTema,
} from "@/lib/tenant-site-themes";
import { ClassicoAparenciaEditor } from "@/components/tenant/classico-aparencia-editor";
import { corPropriaDoClassico, type ClassicoPaletaSlug } from "@/lib/tenant-site-themes";
import { useState } from "react";

export type AparenciaItemStatus = {
  slug: string;
  premium: boolean;
  liberado: boolean;
  congelado?: boolean;
};

type AparenciaPublicaFieldsProps = {
  temaSlug: TemaSlug;
  paletaSlug: PaletaSlug;
  corAccent?: string | null;
  temasStatus: AparenciaItemStatus[];
  paletasStatus: AparenciaItemStatus[];
  temaError?: string;
  paletaError?: string;
  corAccentError?: string;
  nicho?: string | null;
  /** Clássico: paleta própria, base invertida e prévia ao vivo. */
  paletaClassico?: ClassicoPaletaSlug;
  baseClara?: boolean;
  previewHref?: string;
  /** Editor do Meu Site: sem prévia própria (a prévia ao vivo fica ao lado). */
  semPrevia?: boolean;
  /** Avisa a cada escolha (o editor lê os campos e atualiza a prévia). */
  onChange?: () => void;
};

function resolveInitialAccent(
  corAccent: string | null | undefined,
  paletaSlug: PaletaSlug,
): string {
  return (
    normalizeHexColor(corAccent) ??
    TENANT_PALETAS.find((p) => p.slug === paletaSlug)?.accent ??
    STORE_ACCENT_PRESETS[0]
  );
}

export function AparenciaPublicaFields({
  temaSlug: initialTemaSlug,
  paletaSlug: initialPaletaSlug,
  corAccent: initialCorAccent,
  temasStatus,
  temaError,
  corAccentError,
  nicho,
  paletaClassico = "latao",
  baseClara = false,
  previewHref = "/",
  semPrevia = false,
  onChange,
}: AparenciaPublicaFieldsProps) {
  const catalogo = temasDoNicho(nicho);
  const temaInicial = catalogo.some((tema) => tema.slug === initialTemaSlug)
    ? initialTemaSlug
    : (catalogo[0]?.slug ?? initialTemaSlug);
  const [selectedTema, setSelectedTema] = useState<TemaSlug>(temaInicial);
  const [selectedAccent, setSelectedAccent] = useState(
    resolveInitialAccent(initialCorAccent, initialPaletaSlug),
  );

  const statusTema = Object.fromEntries(
    temasStatus.map((item) => [item.slug, item]),
  );

  return (
    <section className="space-y-6 border-t border-border pt-6">
      <input type="hidden" name="temaSlug" value={selectedTema} />
      {selectedTema === "classico" ? null : (
        <>
          {/* Mantém paleta legada estável; o accent customizado é a fonte da verdade. */}
          <input type="hidden" name="paletaSlug" value={initialPaletaSlug} />
          <input type="hidden" name="corAccent" value={selectedAccent} />
        </>
      )}

      <div>
        <h3 className="text-base font-semibold text-foreground">
          Aparência da página pública
        </h3>
        <p className="mt-1 text-sm text-muted">
          Escolha o estilo visual e a cor de destaque da sua página para clientes.
          {nicho === "ESTETICA"
            ? " Os temas abaixo são exclusivos de estética."
            : ""}
        </p>
      </div>

      <TemaSelector
        initialSlug={initialTemaSlug}
        selectedSlug={selectedTema}
        accentColor={selectedAccent}
        statusBySlug={statusTema}
        onSelect={(slug) => {
          setSelectedTema(slug);
          onChange?.();
        }}
        error={temaError}
        nicho={nicho}
      />
      {selectedTema === "classico" ? (
        <ClassicoAparenciaEditor
          paletaInicial={paletaClassico}
          corInicial={initialTemaSlug === "classico" ? corPropriaDoClassico(initialCorAccent) : null}
          baseClaraInicial={baseClara}
          previewHref={previewHref}
          semPrevia={semPrevia}
          onChange={onChange}
        />
      ) : (
        <AccentColorPicker
          selectedAccent={selectedAccent}
          onSelect={(cor) => {
            setSelectedAccent(cor);
            onChange?.();
          }}
          error={corAccentError}
        />
      )}
    </section>
  );
}

function handleDesbloquear(tipo: "TEMAS" | "PALETAS" = "TEMAS") {
  window.location.href = `/dashboard?aba=pacotes&tipo=${tipo}`;
}

function TemaSelector({
  initialSlug,
  selectedSlug,
  accentColor,
  statusBySlug,
  onSelect,
  error,
  nicho,
}: {
  initialSlug: TemaSlug;
  selectedSlug: TemaSlug;
  accentColor: string;
  statusBySlug: Record<string, AparenciaItemStatus | undefined>;
  onSelect: (slug: TemaSlug) => void;
  error?: string;
  nicho?: string | null;
}) {
  const temas = temasDoNicho(nicho);
  return (
    <div className="space-y-3">
      <p className="text-sm font-medium text-foreground">Tema</p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {temas.map((tema) => {
          const status = statusBySlug[tema.slug];
          const congelado = Boolean(status?.congelado);
          const bloqueado = status ? !status.liberado : false;

          return (
            <TemaCard
              key={tema.slug}
              tema={tema}
              initialSelected={initialSlug}
              isSelected={selectedSlug === tema.slug}
              accentColor={accentColor}
              bloqueado={bloqueado}
              congelado={congelado}
              onSelect={onSelect}
            />
          );
        })}
      </div>
      {error ? <p className="text-sm text-error">{error}</p> : null}
    </div>
  );
}

function TemaCard({
  tema,
  initialSelected,
  isSelected,
  accentColor,
  bloqueado,
  congelado,
  onSelect,
}: {
  tema: TenantTema;
  initialSelected: TemaSlug;
  isSelected: boolean;
  accentColor: string;
  bloqueado: boolean;
  congelado: boolean;
  onSelect: (slug: TemaSlug) => void;
}) {
  return (
    <div className={cn("flex flex-col gap-2", bloqueado ? "opacity-55" : "")}>
      <label
        className={cn(
          "group flex flex-col gap-2",
          bloqueado ? "cursor-not-allowed" : "cursor-pointer",
        )}
      >
        <input
          type="radio"
          value={tema.slug}
          defaultChecked={tema.slug === initialSelected}
          disabled={bloqueado}
          className="sr-only"
          onChange={() => {
            if (!bloqueado) {
              onSelect(tema.slug);
            }
          }}
        />
        <div
          className={cn(
            "relative min-h-[110px] min-w-[160px] overflow-hidden rounded-lg border-2 transition-colors",
            isSelected && !bloqueado
              ? "border-current"
              : "border-border group-hover:border-border/80",
          )}
          style={isSelected && !bloqueado ? { borderColor: accentColor } : undefined}
        >
          <TemaThumbnail slug={tema.slug} accentColor={accentColor} />
          {bloqueado ? (
            <div className="absolute inset-0 flex items-center justify-center bg-background/55">
              <span className="text-2xl" aria-hidden>
                🔒
              </span>
            </div>
          ) : null}
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-bold text-foreground">{tema.nome}</span>
          {bloqueado ? (
            <span className="rounded-full bg-[color-mix(in_srgb,var(--accent)_15%,transparent)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[var(--accent)]">
              {congelado ? "Congelado" : "Exclusivo"}
            </span>
          ) : isSelected ? (
            <span
              className="rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide"
              style={{
                color: accentColor,
                backgroundColor: `color-mix(in srgb, ${accentColor} 12%, transparent)`,
              }}
            >
              Ativo
            </span>
          ) : null}
        </div>
      </label>
      {bloqueado ? (
        congelado ? (
          <p className="text-xs text-muted">
            Confirme seu pagamento para reativar.
          </p>
        ) : (
          <button
            type="button"
            onClick={() => handleDesbloquear("TEMAS")}
            className="text-left text-xs font-semibold text-foreground underline-offset-2 hover:underline"
          >
            Desbloquear
          </button>
        )
      ) : null}
    </div>
  );
}

function TemaThumbnail({
  slug,
  accentColor,
}: {
  slug: TemaSlug;
  accentColor: string;
}) {
  if (slug === "premium") {
    return (
      <div
        aria-hidden
        className="relative flex h-full min-h-[110px] w-full items-center justify-center bg-[#080808]"
      >
        <div className="relative flex w-12 items-center justify-center">
          <div className="h-px w-full bg-white/20" />
          <div
            className="absolute h-1 w-1 rounded-full"
            style={{ backgroundColor: accentColor }}
          />
        </div>
      </div>
    );
  }

  if (slug === "vintage") {
    return (
      <div aria-hidden className="flex h-full min-h-[110px] w-full flex-col bg-[#1A1209]">
        <div className="flex h-5 items-center justify-center border-b border-[#F5EDD8]/10">
          <div className="h-1 w-6 rounded-sm bg-[#FAF5E8]/25" />
        </div>
        <div className="relative flex flex-1 flex-col">
          <div className="h-[35%] bg-[#1A1209]" />
          <div
            className="relative h-[18%] bg-[#F5EDD8]"
            style={{ clipPath: "polygon(0 0, 100% 40%, 100% 100%, 0 100%)" }}
          >
            <div
              className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rotate-45"
              style={{ backgroundColor: accentColor }}
            />
          </div>
          <div className="flex-1 bg-[#F5EDD8]/80" />
        </div>
        <div className="h-4 bg-[#1A1209]" />
      </div>
    );
  }

  if (slug === "speakeasy") {
    return (
      <div
        aria-hidden
        className="relative flex h-full min-h-[110px] w-full flex-col items-center justify-center bg-[#0E0D0B]"
      >
        <div
          className="absolute inset-x-0 top-0 h-px"
          style={{ backgroundColor: `color-mix(in srgb, ${accentColor} 40%, transparent)` }}
        />
        <div
          className="h-px w-10"
          style={{ backgroundColor: accentColor, opacity: 0.6 }}
        />
        <div className="mt-2 h-1.5 w-14 rounded-sm bg-[#F0EDE8]/15" />
        <div
          className="absolute inset-x-0 bottom-0 h-px"
          style={{ backgroundColor: `color-mix(in srgb, ${accentColor} 25%, transparent)` }}
        />
      </div>
    );
  }

  if (slug === "heritage") {
    return (
      <div
        aria-hidden
        className="relative flex h-full min-h-[110px] w-full overflow-hidden bg-[#F5F0E6]"
      >
        <div className="relative w-[58%] bg-[#2A2A22]">
          <div className="absolute inset-0 bg-gradient-to-r from-transparent to-[#3D3D2E]/70" />
          <div className="absolute bottom-2 left-2 flex items-center gap-1">
            <div className="h-px w-3 bg-[#F5F0E6]/50" />
            <div className="h-1 w-5 rounded-sm bg-[#C4A265]" />
          </div>
        </div>
        <div className="flex w-[42%] flex-col justify-center bg-[#3D3D2E] px-2">
          <div className="h-1 w-8 rounded-sm bg-[#C4A265]/70" />
          <div className="mt-2 h-1.5 w-12 rounded-sm bg-[#F5F0E6]/80" />
          <div className="mt-1.5 h-1 w-10 rounded-sm bg-[#F5F0E6]/35" />
          <div
            className="mt-3 h-4 w-10 rounded-[2px] border"
            style={{ borderColor: `color-mix(in srgb, ${accentColor} 70%, #F5F0E6)` }}
          />
        </div>
      </div>
    );
  }

  if (slug === "studio") {
    return (
      <div
        aria-hidden
        className="relative flex h-full min-h-[110px] w-full overflow-hidden bg-[#FAFAF8]"
      >
        <div className="flex w-[52%] flex-col justify-center px-2.5">
          <div className="h-1 w-10 rounded-sm bg-[#E8652E]/80" />
          <div className="mt-2 h-2 w-14 rounded-sm bg-[#1a1a1a]/80" />
          <div className="mt-1.5 h-1 w-12 rounded-sm bg-[#1a1a1a]/25" />
          <div className="mt-3 h-4 w-11 rounded-md bg-[#1B5E3B]" />
        </div>
        <div className="relative w-[48%]">
          <div className="absolute left-2 top-3 h-8 w-8 rounded-full bg-[#1B5E3B]/25" />
          <div className="absolute right-3 top-2 h-6 w-6 rounded-full bg-[#E8652E]/35" />
          <div className="absolute bottom-3 left-4 h-10 w-10 rounded-full bg-[#1B5E3B]/40" />
          <div className="absolute bottom-5 right-2 h-7 w-7 rounded-full bg-[#111210]/20" />
        </div>
      </div>
    );
  }

  if (slug === "craft") {
    return (
      <div
        aria-hidden
        className="relative flex h-full min-h-[110px] w-full flex-col justify-end overflow-hidden bg-[#0a0a0a] px-2.5 pb-2.5"
      >
        <div className="absolute inset-0 bg-gradient-to-t from-black via-[#141414]/80 to-[#2a2418]/60" />
        <div className="relative">
          <div className="h-1 w-8 bg-[#C9A24B]" />
          <div className="mt-2 h-2 w-16 bg-white/90" />
          <div
            className="mt-2 h-4 w-12 border"
            style={{ borderColor: accentColor }}
          />
        </div>
      </div>
    );
  }

  if (slug === "portrait") {
    return (
      <div
        aria-hidden
        className="relative flex h-full min-h-[110px] w-full overflow-hidden bg-[#1E2218]"
      >
        <div className="w-1/2 bg-[#2A2E22]">
          <div className="h-full w-full bg-gradient-to-r from-[#333828] to-transparent" />
        </div>
        <div className="flex w-1/2 flex-col justify-center px-2">
          <div className="h-2 w-12 bg-[#F0E6D0]/90" />
          <div className="mt-2 space-y-1">
            <div className="flex items-center justify-between gap-1 border-b border-[#444838] pb-1">
              <div className="h-1 w-8 bg-[#F0E6D0]/40" />
              <div className="h-1 w-4 bg-[#C9945A]" />
            </div>
            <div className="flex items-center justify-between gap-1 border-b border-[#444838] pb-1">
              <div className="h-1 w-7 bg-[#F0E6D0]/30" />
              <div className="h-1 w-3 bg-[#C9945A]" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (slug === "prestige") {
    return (
      <div
        aria-hidden
        className="relative flex h-full min-h-[110px] w-full overflow-hidden bg-[#111111]"
      >
        <div
          className="absolute inset-x-0 top-0 h-px"
          style={{ backgroundColor: accentColor }}
        />
        <div className="w-[58%] bg-[#1a1a1a]" />
        <div className="flex w-[42%] flex-col justify-center px-2">
          <div className="h-1 w-10 bg-[#C9A24B]/80" />
          <div className="mt-2 h-1.5 w-12 bg-[#F0E6D0]/80" />
          <div className="mt-3 h-4 w-10 rounded-[2px] bg-[#C9A24B]" />
        </div>
      </div>
    );
  }

  if (slug === "street") {
    return (
      <div
        aria-hidden
        className="relative flex h-full min-h-[110px] w-full flex-col justify-end overflow-hidden bg-[#0C0C0C] px-2.5 pb-2.5"
      >
        <div className="absolute inset-0 bg-[#161616]/80" />
        <div className="relative">
          <div className="h-2 w-16 bg-white" />
          <div className="mt-1 h-1 w-12 bg-white/30" />
          <div className="mt-2 h-4 w-12 bg-[#CCFF00]" />
        </div>
      </div>
    );
  }

  if (slug === "rosa-quartzo") {
    return (
      <div aria-hidden className="flex h-full min-h-[110px] w-full flex-col bg-[#FAFAF8]">
        <div className="flex h-5 items-center px-2">
          <div className="h-1.5 w-8 rounded-full bg-[#E8A0BF]/70" />
        </div>
        <div className="mx-2 flex-1 rounded-md bg-gradient-to-br from-[#E8A0BF]/35 to-[#C9A96E]/20" />
        <div className="grid grid-cols-3 gap-1 p-2">
          <div className="h-4 rounded-sm bg-[#E8A0BF]/50" />
          <div className="h-4 rounded-sm bg-[#C9A96E]/45" />
          <div className="h-4 rounded-sm bg-[#2D2D2D]/10" />
        </div>
      </div>
    );
  }

  if (slug === "nude-natural") {
    return (
      <div aria-hidden className="flex h-full min-h-[110px] w-full flex-col bg-[#F5F0EB]">
        <div className="h-6 bg-[#C4956A]/30" />
        <div className="flex flex-1 items-end gap-1 p-2">
          <div className="h-8 flex-1 rounded-sm bg-[#C4956A]/55" />
          <div className="h-10 flex-1 rounded-sm bg-[#8B9F82]/50" />
          <div className="h-6 flex-1 rounded-sm bg-[#3D2E1E]/20" />
        </div>
      </div>
    );
  }

  if (slug === "black") {
    return (
      <div
        aria-hidden
        className="relative flex h-full min-h-[110px] w-full flex-col items-center justify-center bg-[#1A1A1A]"
      >
        <div className="absolute inset-x-0 top-0 h-px bg-[#F3EEE6]/40" />
        <div className="h-1 w-10 bg-[#F3EEE6]" />
        <div className="mt-2 h-1.5 w-14 rounded-sm bg-[#F3EEE6]/80" />
        <div className="mt-2 h-4 w-10 rounded-[2px] border border-[#F3EEE6]/60" />
        <div className="absolute inset-x-0 bottom-0 h-px bg-[#F3EEE6]/20" />
      </div>
    );
  }

  if (slug === "lavanda") {
    return (
      <div aria-hidden className="relative flex h-full min-h-[110px] w-full overflow-hidden bg-white">
        <div className="flex w-[55%] flex-col justify-center px-2">
          <div className="h-1 w-8 rounded-sm bg-[#9B8EC4]" />
          <div className="mt-2 h-2 w-12 rounded-sm bg-[#333]/70" />
          <div className="mt-1.5 h-1 w-10 rounded-sm bg-[#D4A5A5]/70" />
        </div>
        <div className="relative w-[45%] bg-[#F7F5FB]">
          <div className="absolute right-2 top-3 h-8 w-8 rounded-full bg-[#9B8EC4]/35" />
          <div className="absolute bottom-3 left-2 h-10 w-10 rounded-full bg-[#D4A5A5]/40" />
        </div>
      </div>
    );
  }

  return (
    <div aria-hidden className="flex h-full min-h-[110px] w-full flex-col bg-[#FFF8F0]">
      <div className="flex h-5 items-center px-2">
        <div className="h-1.5 w-6 rounded-sm bg-[#1A1208]/20" />
      </div>
      <div className="relative mx-2 flex-1 overflow-hidden rounded-sm bg-[#1A1208]/25">
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#1A1208]/60 to-transparent" />
        <div className="absolute bottom-1.5 left-1.5 flex items-center gap-1">
          <div className="h-px w-2" style={{ backgroundColor: accentColor }} />
          <div className="h-1 w-8 rounded-sm bg-white/80" />
        </div>
      </div>
      <div className="grid flex-1 grid-cols-2 gap-1 p-2">
        <div className="rounded-sm border" style={{ borderColor: accentColor }} />
        <div className="rounded-sm bg-[#F0E8DC]" />
      </div>
      <div className="h-4 bg-[#1A1208]" />
    </div>
  );
}

function AccentColorPicker({
  selectedAccent,
  onSelect,
  error,
}: {
  selectedAccent: string;
  onSelect: (hex: string) => void;
  error?: string;
}) {
  const selectedNormalized =
    normalizeHexColor(selectedAccent) ?? STORE_ACCENT_PRESETS[0];
  const [hexDraft, setHexDraft] = useState(selectedNormalized.replace(/^#/, ""));
  const isCustom = !STORE_ACCENT_PRESETS.some(
    (c) => c.toUpperCase() === selectedNormalized.toUpperCase(),
  );
  const checkColor = getAccentTextColor(selectedNormalized);

  function applyHex(raw: string) {
    const normalized = normalizeHexColor(raw.startsWith("#") ? raw : `#${raw}`);
    if (normalized) {
      onSelect(normalized);
      setHexDraft(normalized.replace(/^#/, ""));
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <p className="text-sm font-medium text-foreground">Paleta de cores</p>
        <p className="mt-1 text-xs text-muted">
          Define a cor de destaque (botões, ícones e links). O restante do tema permanece igual.
        </p>
      </div>

      <div className="grid grid-cols-5 gap-3 sm:grid-cols-10">
        {STORE_ACCENT_PRESETS.map((color) => {
          const isSelected = color.toUpperCase() === selectedNormalized.toUpperCase();
          return (
            <button
              key={color}
              type="button"
              aria-label={`Selecionar cor ${color}`}
              aria-pressed={isSelected}
              onClick={() => applyHex(color)}
              className={cn(
                "relative mx-auto flex h-9 w-9 items-center justify-center rounded-full border-2 transition-transform",
                isSelected
                  ? "scale-110 border-foreground"
                  : "border-transparent hover:scale-105",
              )}
              style={{ backgroundColor: color }}
            >
              {isSelected ? (
                <svg
                  aria-hidden
                  viewBox="0 0 16 16"
                  className="h-4 w-4 drop-shadow-sm"
                  fill="none"
                  stroke={checkColor}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M3.5 8.5 6.5 11.5 12.5 4.5" />
                </svg>
              ) : null}
            </button>
          );
        })}
      </div>

      <div className="space-y-2">
        <p className="text-sm font-medium text-foreground">Cor personalizada</p>
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="color"
            aria-label="Seletor de cor"
            value={selectedNormalized}
            onChange={(event) => applyHex(event.target.value)}
            className="h-10 w-12 cursor-pointer rounded border border-border bg-transparent p-1"
          />
          <div className="flex items-center gap-1 rounded-xl border border-border px-3 py-2">
            <span className="text-sm text-muted">#</span>
            <input
              type="text"
              inputMode="text"
              spellCheck={false}
              aria-label="Hexadecimal da cor"
              placeholder="2563EB"
              value={hexDraft}
              onChange={(event) => {
                const raw = event.target.value.replace(/[^0-9a-fA-F]/g, "").slice(0, 6);
                setHexDraft(raw);
                if (raw.length === 3 || raw.length === 6) {
                  applyHex(`#${raw}`);
                }
              }}
              className="w-24 bg-transparent text-sm uppercase outline-none"
            />
          </div>
          {isCustom ? (
            <span className="text-xs text-muted">Personalizada</span>
          ) : null}
        </div>
      </div>

      {error ? <p className="text-sm text-error">{error}</p> : null}
    </div>
  );
}
