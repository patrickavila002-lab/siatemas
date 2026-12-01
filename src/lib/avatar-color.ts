/** Cor consistente por hash do nome (mesma entrada → mesma cor). */
export function avatarColorFromNome(
  nome: string,
  palette: readonly string[],
): string {
  let hash = 0;
  for (let i = 0; i < nome.length; i++) {
    hash = nome.charCodeAt(i) + ((hash << 5) - hash);
  }
  return palette[Math.abs(hash) % palette.length];
}

export const CLIENTE_AVATAR_PALETTE = [
  "var(--accent-clientes)",
  "var(--primary, var(--accent))",
  "color-mix(in srgb, var(--accent-clientes) 70%, var(--primary, var(--accent)))",
  "color-mix(in srgb, var(--primary, var(--accent)) 60%, var(--accent-clientes))",
] as const;

export function avatarColorCliente(nome: string): string {
  return avatarColorFromNome(nome, CLIENTE_AVATAR_PALETTE);
}

export const PET_AVATAR_PALETTE = [
  "color-mix(in srgb, var(--accent-clientes) 85%, #c4a35a)",
  "color-mix(in srgb, var(--primary, var(--accent)) 75%, #8b6914)",
  "color-mix(in srgb, var(--accent-clientes) 55%, #5c7a3a)",
  "color-mix(in srgb, var(--primary, var(--accent)) 50%, #b45309)",
] as const;

export function avatarColorPet(nome: string): string {
  return avatarColorFromNome(nome, PET_AVATAR_PALETTE);
}
