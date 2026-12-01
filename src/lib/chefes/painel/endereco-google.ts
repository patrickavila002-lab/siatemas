/**
 * Endereço do Google Maps (formattedAddress) em campos do formulário.
 * "R. Barão do Rio Branco, 123 - Centro, São Paulo - SP, 01000-000, Brasil"
 * → logradouro, número, bairro, cidade, UF, CEP. Módulo puro.
 */

export type EnderecoPartes = {
  cep: string | null;
  logradouro: string | null;
  numero: string | null;
  bairro: string | null;
  cidade: string | null;
  estado: string | null;
};

export function partesDoEndereco(endereco: string | null | undefined): EnderecoPartes {
  const vazio: EnderecoPartes = { cep: null, logradouro: null, numero: null, bairro: null, cidade: null, estado: null };
  if (!endereco?.trim()) return vazio;
  const r = { ...vazio };

  const cep = endereco.match(/\b(\d{5})-?(\d{3})\b/);
  if (cep) r.cep = `${cep[1]}-${cep[2]}`;

  const partes = endereco
    .split(",")
    .map((p) => p.trim())
    .filter((p) => p && !/^(brasil|brazil)$/i.test(p) && !/^\d{5}-?\d{3}$/.test(p));

  const iCidade = partes.findIndex((p) => /^.+?\s+-\s+[A-Z]{2}$/.test(p));
  if (iCidade >= 0) {
    const m = partes[iCidade].match(/^(.+?)\s+-\s+([A-Z]{2})$/)!;
    r.cidade = m[1].trim();
    r.estado = m[2];
  }

  const antes = iCidade >= 0 ? partes.slice(0, iCidade) : partes.slice(0, 2);
  if (antes[0]) {
    // Sem número: "R. X - Centro".
    const [rua, bairro] = antes[0].split(/\s+-\s+/);
    r.logradouro = rua?.trim() || null;
    if (bairro && antes.length === 1) r.bairro = bairro.trim();
  }
  if (antes[1]) {
    const m = antes[1].match(/^(\d+[A-Za-z]?|s\/n|S\/N)\s*(?:-\s*(.+))?$/);
    if (m) {
      r.numero = m[1];
      if (m[2]) r.bairro = m[2].trim();
    } else {
      r.bairro = antes[1];
    }
  }
  return r;
}
