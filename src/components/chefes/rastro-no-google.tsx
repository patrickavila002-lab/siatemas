"use client";

/**
 * Inspetor Rastro dentro de "Informações do negócio": em vez de digitar o
 * que o Google já sabe, o dono confirma "é este?" e os campos vazios são
 * preenchidos. Nunca sobrescreve o que o dono já escreveu: campo diferente
 * só troca se ele tocar em "usar o do Google".
 */
import { useState } from "react";

import { acharNoGoogleAcao, type NegocioNoGoogle } from "@/actions/tenant/chefes-configuracoes";
import { MarcaExemplo, SeloChefe, SimboloChefe, useChefes, useGerar } from "@/components/chefes/chefe-ui";
import type { EnderecoPartes } from "@/lib/chefes/painel/endereco-google";

export type CampoRastro = "endereco" | "telefone" | "site";

export type ValoresAtuais = { endereco: string; telefone: string; site: string };

export type Preenchimento = {
  endereco?: EnderecoPartes;
  telefone?: string;
  site?: string;
};

const EXEMPLO: NegocioNoGoogle = {
  nome: "Studio Aurora Estética",
  endereco: "Rua de Exemplo, 100 - Centro, São Paulo - SP, 01000-000, Brasil",
  partes: {
    cep: "01000-000",
    logradouro: "Rua de Exemplo",
    numero: "214",
    bairro: "Centro",
    cidade: "São Paulo",
    estado: "MG",
  },
  telefone: "(11) 0000-0000",
  site: null,
  linkMaps: null,
  categoria: "Clínica de estética",
  nota: 4.8,
  totalAvaliacoes: 112,
};

const so = (s: string) => s.toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, "");
const digitos = (s: string) => s.replace(/\D/g, "").replace(/^55(?=\d{10,11}$)/, "");
const host = (s: string) => s.toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/.*$/, "");

function enderecoCurto(p: EnderecoPartes, bruto: string | null): string {
  const rua = [p.logradouro, p.numero].filter(Boolean).join(", ");
  const resto = [p.bairro, p.cidade && p.estado ? `${p.cidade} - ${p.estado}` : p.cidade].filter(Boolean).join(", ");
  return [rua, resto].filter(Boolean).join(" · ") || (bruto ?? "");
}

type Estado = "preencher" | "igual" | "diferente";

function comparar(google: string, aqui: string, igual: (a: string, b: string) => boolean): Estado {
  if (!aqui.trim()) return "preencher";
  return igual(google, aqui) ? "igual" : "diferente";
}

const ROTULO_ESTADO: Record<Estado, string> = {
  preencher: "vai preencher",
  igual: "igual ao seu",
  diferente: "diferente do seu",
};

export function RastroNoGoogle({
  tenantSlug,
  lerAtuais,
  lerBusca,
  onPreencher,
}: {
  tenantSlug: string;
  lerAtuais: () => ValoresAtuais;
  /** Nome e cidade do formulário (podem ainda não estar salvos). */
  lerBusca?: () => { nome: string; cidade: string };
  onPreencher: (p: Preenchimento) => void;
}) {
  const { modo, abrirAviso } = useChefes();
  // Busca no Maps sem IA: basta o plano liberado, não exige chave de IA.
  const { gerar, gerando } = useGerar({ semModelo: true });
  const [achado, setAchado] = useState<NegocioNoGoogle | null | "nada">(modo === "exemplo" ? EXEMPLO : null);
  const [atuais, setAtuais] = useState<ValoresAtuais | null>(null);
  const [feito, setFeito] = useState<CampoRastro[]>([]);

  async function procurar() {
    const busca = lerBusca?.() ?? { nome: "", cidade: "" };
    const r = await gerar(() =>
      acharNoGoogleAcao(tenantSlug, {
        nome: busca.nome.trim() || undefined,
        cidade: busca.cidade.trim() || undefined,
      }),
    );
    if (r === null) return;
    setAtuais(lerAtuaisSeguro(lerAtuais));
    setFeito([]);
    setAchado(r ?? "nada");
  }

  const g = achado && achado !== "nada" ? achado : null;
  const v = atuais ?? { endereco: "", telefone: "", site: "" };
  const linhas: Array<{ campo: CampoRastro; rotulo: string; valor: string; estado: Estado }> = [];
  if (g) {
    if (g.endereco) {
      const curto = enderecoCurto(g.partes, g.endereco);
      linhas.push({
        campo: "endereco",
        rotulo: "Endereço",
        valor: curto,
        estado: comparar(`${g.partes.logradouro ?? ""}${g.partes.numero ?? ""}`, v.endereco, (a, b) => so(a) === so(b)),
      });
    }
    if (g.telefone) {
      linhas.push({
        campo: "telefone",
        rotulo: "Telefone",
        valor: g.telefone,
        estado: comparar(g.telefone, v.telefone, (a, b) => digitos(a) === digitos(b)),
      });
    }
    if (g.site) {
      linhas.push({
        campo: "site",
        rotulo: "Site",
        valor: g.site,
        estado: comparar(g.site, v.site, (a, b) => host(a) === host(b)),
      });
    }
  }
  const vazios = linhas.filter((l) => l.estado === "preencher" && !feito.includes(l.campo));

  function aplicar(campos: CampoRastro[]) {
    if (modo === "exemplo") {
      abrirAviso();
      return;
    }
    if (!g) return;
    const p: Preenchimento = {};
    if (campos.includes("endereco")) p.endereco = g.partes;
    if (campos.includes("telefone") && g.telefone) p.telefone = g.telefone;
    if (campos.includes("site") && g.site) p.site = g.site;
    onPreencher(p);
    setFeito((f) => [...new Set([...f, ...campos])]);
  }

  return (
    <section data-chefe="rastro" aria-label="Inspetor Rastro" className="rounded-xl border border-[var(--chefe-linha)]">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <SeloChefe id="rastro" />
        <MarcaExemplo />
      </div>

      {!g ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--chefe-linha)] px-4 py-3">
          <p className="text-[15px] text-foreground">
            {achado === "nada"
              ? "Não achei seu negócio no Google Maps com este nome e cidade."
              : "O Google já sabe seu endereço, telefone e site. Eu trago para cá."}
          </p>
          <button
            type="button"
            onClick={procurar}
            disabled={gerando}
            aria-busy={gerando}
            className="min-h-11 rounded-lg bg-[var(--chefe)] px-4 text-[15px] font-semibold text-surface disabled:opacity-70"
          >
            {gerando ? <span className="chefe-gerando">Procurando…</span> : "Procurar no Google"}
          </button>
        </div>
      ) : (
        <div className="border-t border-[var(--chefe-linha)]">
          <div className="flex items-start gap-3 bg-[var(--chefe-suave)] px-4 py-3">
            <span className="mt-0.5 text-[var(--chefe)]">
              <SimboloChefe id="rastro" tamanho={22} />
            </span>
            <div className="min-w-0">
              <p className="text-base font-semibold text-foreground">É este o seu negócio?</p>
              <p className="text-[15px] text-foreground">
                <strong className="font-semibold">{g.nome}</strong>
                {g.categoria ? <span className="text-muted"> · {g.categoria}</span> : null}
                {g.nota !== null ? (
                  <span className="text-muted">
                    {" "}
                    · {g.nota.toLocaleString("pt-BR", { minimumFractionDigits: 1 })}★
                    {g.totalAvaliacoes !== null ? ` (${g.totalAvaliacoes})` : ""}
                  </span>
                ) : null}
              </p>
            </div>
          </div>

          <dl className="divide-y divide-border">
            {linhas.map((l) => {
              const ok = feito.includes(l.campo) || l.estado === "igual";
              return (
                <div key={l.campo} className="grid gap-1 px-4 py-3 sm:grid-cols-[6.5rem_1fr_auto] sm:items-center sm:gap-3">
                  <dt className="text-[15px] font-semibold text-muted">{l.rotulo}</dt>
                  <dd className="min-w-0 break-words text-[15px] text-foreground">{l.valor}</dd>
                  <dd className="text-[15px]">
                    {ok ? (
                      <span className="font-semibold text-[var(--chefe)]">
                        {feito.includes(l.campo) ? "✓ preenchido" : "✓ igual ao seu"}
                      </span>
                    ) : l.estado === "diferente" ? (
                      <button
                        type="button"
                        onClick={() => aplicar([l.campo])}
                        className="min-h-11 font-semibold text-[var(--chefe)] underline underline-offset-4"
                      >
                        Usar o do Google
                      </button>
                    ) : (
                      <span className="text-muted">{ROTULO_ESTADO[l.estado]}</span>
                    )}
                  </dd>
                </div>
              );
            })}
          </dl>

          <div className="flex flex-wrap items-center gap-3 border-t border-border px-4 py-3">
            {vazios.length ? (
              <button
                type="button"
                onClick={() => aplicar(vazios.map((l) => l.campo))}
                className="min-h-11 rounded-lg bg-[var(--chefe)] px-4 text-[15px] font-semibold text-surface"
              >
                Sim, é o meu · preencher {vazios.length === 1 ? "1 campo" : `${vazios.length} campos`}
              </button>
            ) : (
              <p className="text-[15px] text-foreground">
                {feito.length ? "Pronto. Confira e salve no fim da página." : "Seus dados já batem com o Google."}
              </p>
            )}
            <button
              type="button"
              onClick={() => (modo === "exemplo" ? abrirAviso() : setAchado(null))}
              className="min-h-11 px-2 text-[15px] font-semibold text-muted hover:text-foreground"
            >
              Não é este
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

function lerAtuaisSeguro(ler: () => ValoresAtuais): ValoresAtuais {
  try {
    return ler();
  } catch {
    return { endereco: "", telefone: "", site: "" };
  }
}
