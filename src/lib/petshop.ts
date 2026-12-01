export const PORTE_VALUES = ["PEQUENO", "MEDIO", "GRANDE", "GIGANTE"] as const;
export type PortePet = (typeof PORTE_VALUES)[number];

export const SEXO_VALUES = ["MACHO", "FEMEA"] as const;
export type SexoPet = (typeof SEXO_VALUES)[number];

export const TEMPERAMENTO_VALUES = [
  "DOCIL",
  "AGITADO",
  "AGRESSIVO",
  "MEDROSO",
] as const;
export type TemperamentoPet = (typeof TEMPERAMENTO_VALUES)[number];

export const PORTE_LABELS: Record<PortePet, string> = {
  PEQUENO: "Pequeno",
  MEDIO: "Médio",
  GRANDE: "Grande",
  GIGANTE: "Gigante",
};

export const SEXO_LABELS: Record<SexoPet, string> = {
  MACHO: "Macho",
  FEMEA: "Fêmea",
};

export const TEMPERAMENTO_LABELS: Record<TemperamentoPet, string> = {
  DOCIL: "🟢 Dócil",
  AGITADO: "🟡 Agitado",
  AGRESSIVO: "🔴 Agressivo",
  MEDROSO: "😰 Medroso",
};

export const TEMPERAMENTO_BADGE_CLASS: Record<TemperamentoPet, string> = {
  DOCIL:
    "bg-status-confirmado/12 text-status-confirmado ring-1 ring-status-confirmado/25",
  AGITADO:
    "bg-amber-500/12 text-amber-800 ring-1 ring-amber-500/30 dark:text-amber-200",
  AGRESSIVO: "bg-error/12 text-error ring-1 ring-error/25",
  MEDROSO:
    "bg-sky-500/12 text-sky-800 ring-1 ring-sky-500/25 dark:text-sky-200",
};

export const VACINAS_COMUNS = [
  "Antirrábica",
  "V8",
  "V10",
  "Giárdia",
  "Gripe canina",
  "Leishmaniose",
] as const;

export function isPortePet(value: string | null | undefined): value is PortePet {
  return (
    typeof value === "string" &&
    (PORTE_VALUES as readonly string[]).includes(value)
  );
}

export function isSexoPet(value: string | null | undefined): value is SexoPet {
  return (
    typeof value === "string" &&
    (SEXO_VALUES as readonly string[]).includes(value)
  );
}

export function isTemperamentoPet(
  value: string | null | undefined,
): value is TemperamentoPet {
  return (
    typeof value === "string" &&
    (TEMPERAMENTO_VALUES as readonly string[]).includes(value)
  );
}

export function labelPorte(value: string | null | undefined): string {
  return isPortePet(value) ? PORTE_LABELS[value] : "—";
}

export function labelSexo(value: string | null | undefined): string {
  return isSexoPet(value) ? SEXO_LABELS[value] : "—";
}

export function labelTemperamento(value: string | null | undefined): string {
  return isTemperamentoPet(value) ? TEMPERAMENTO_LABELS[value] : "—";
}

export function toDateInputValue(
  date: Date | string | null | undefined,
): string {
  if (!date) return "";
  const value = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(value.getTime())) return "";
  const year = value.getUTCFullYear();
  const month = String(value.getUTCMonth() + 1).padStart(2, "0");
  const day = String(value.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function parseDateInput(value: string): Date | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const parsed = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function todayKeyLocal(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function isVacinaAtrasada(
  proximaDose: Date | string | null | undefined,
): boolean {
  if (!proximaDose) return false;
  const key = toDateInputValue(proximaDose);
  if (!key) return false;
  return key < todayKeyLocal();
}

export function petTemVacinaAtrasada(
  vacinas: Array<{ proximaDose: Date | string | null }>,
): boolean {
  return vacinas.some((vacina) => isVacinaAtrasada(vacina.proximaDose));
}

export function iniciaisPet(nome: string): string {
  const parts = nome.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const INTERVALO_RETORNO_DIAS_VALUES = [15, 30, 45] as const;
export type IntervaloRetornoDias = (typeof INTERVALO_RETORNO_DIAS_VALUES)[number];
export const INTERVALO_RETORNO_DIAS_DEFAULT = 30;

export const INTERVALO_RETORNO_DIAS_LABELS: Record<IntervaloRetornoDias, string> = {
  15: "A cada 15 dias",
  30: "A cada 30 dias",
  45: "A cada 45 dias",
};

export function isIntervaloRetornoDias(
  value: number,
): value is IntervaloRetornoDias {
  return (INTERVALO_RETORNO_DIAS_VALUES as readonly number[]).includes(value);
}

export function formatarNomePetComRaca(
  nome: string,
  raca: string | null | undefined,
): string {
  const racaTrim = raca?.trim();
  return racaTrim ? `${nome} (${racaTrim})` : nome;
}

export function formatarTituloAtendimentoPet(
  petNome: string,
  raca: string | null | undefined,
  tutorNome: string,
): string {
  return `${formatarNomePetComRaca(petNome, raca)} — ${tutorNome}`;
}

export function petTemAlertaImportante(
  alergias?: string | null,
  observacoes?: string | null,
): boolean {
  return Boolean(alergias?.trim() || observacoes?.trim());
}

export function calcularProximoRetorno(from: Date, dias: number): Date {
  const next = new Date(from);
  next.setDate(next.getDate() + dias);
  return next;
}
