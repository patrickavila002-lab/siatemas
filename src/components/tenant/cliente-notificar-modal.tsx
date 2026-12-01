"use client";

/**
 * WhatsApp para cliente sumido. Com os chefes, o Negociador Trato entra
 * neste mesmo modal: a régua mostra o ritmo da pessoa e o tamanho do sumiço,
 * e um toque troca a mensagem padrão por uma escrita para ela (skill
 * win-back). Uma tentativa por cliente, como manda a skill.
 */
import { useEffect, useState } from "react";
import { toast } from "sonner";

import {
  gerarWinBackAcao,
  lerSumidoAcao,
  marcarWinBackEnviadoAcao,
} from "@/actions/tenant/chefes-clientes";
import { MarcaExemplo, SeloChefe, useChefes, useGerar } from "@/components/chefes/chefe-ui";
import { Button } from "@/components/ui/button";
import { TextareaField } from "@/components/ui/textarea-field";
import type { LeituraSumido } from "@/lib/chefes/painel/trato-sumidos";
import { mensagemClienteSumido } from "@/lib/clientes-config";
import { buildWhatsAppLink } from "@/lib/whatsapp";

type ClienteNotificarModalProps = {
  tenantSlug: string;
  clienteId: string;
  nome: string;
  telefone: string;
  nicho?: string | null;
  onClose: () => void;
};

const DIA_MS = 86_400_000;

function exemplo(nome: string, hoje: number): LeituraSumido {
  const visitas = [128, 107, 86, 64].map((d) => new Date(hoje - d * DIA_MS).toISOString());
  return {
    primeiroNome: nome.trim().split(/\s+/)[0] || nome,
    visitas,
    ultimoServico: "Corte + barba",
    ritmoDias: 21,
    diasSumido: 64,
    jaMandouEm: null,
  };
}

const dataCurta = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit" });

/** Régua do sumiço: visitas no tempo, quando devia ter voltado e hoje. */
function ReguaSumico({ l, hoje }: { l: LeituraSumido; hoje: number }) {
  const pontos = l.visitas.map((v) => new Date(v).getTime());
  if (!pontos.length) {
    return <p className="text-[15px] text-muted">Sem visita atendida registrada ainda.</p>;
  }
  const inicio = pontos[0];
  const fim = hoje;
  const larg = 300;
  const x = (t: number) => 10 + ((t - inicio) / Math.max(1, fim - inicio)) * larg;
  const ultima = pontos[pontos.length - 1];
  const esperado = l.ritmoDias ? ultima + l.ritmoDias * DIA_MS : null;
  const resumo = [
    `${l.visitas.length} visita${l.visitas.length > 1 ? "s" : ""}`,
    l.ritmoDias ? `voltava a cada ${l.ritmoDias} dias` : null,
    l.diasSumido !== null ? `está há ${l.diasSumido} dias sem vir` : null,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <figure className="m-0">
      <div className="flex items-end justify-between gap-3">
        <p className="text-3xl font-bold tabular-nums leading-none text-[var(--chefe)]">
          {l.diasSumido ?? "—"}
          <span className="ml-1 text-base font-semibold text-foreground">dias sem vir</span>
        </p>
        {l.ritmoDias ? (
          <p className="text-[15px] text-muted">
            voltava a cada <strong className="font-semibold text-foreground">{l.ritmoDias}</strong>
          </p>
        ) : null}
      </div>
      <svg viewBox="0 0 320 40" className="mt-3 block h-10 w-full" role="img" aria-label={resumo}>
        <line x1="10" y1="20" x2={x(ultima)} y2="20" stroke="var(--border)" strokeWidth="2" />
        <line
          x1={x(ultima)}
          y1="20"
          x2={x(fim)}
          y2="20"
          stroke="var(--chefe)"
          strokeWidth="3"
          strokeDasharray="5 4"
        />
        {esperado && esperado < fim ? (
          <line x1={x(esperado)} y1="9" x2={x(esperado)} y2="31" stroke="var(--chefe)" strokeWidth="2" />
        ) : null}
        {pontos.map((p) => (
          <circle key={p} cx={x(p)} cy="20" r="5" fill="var(--foreground)" />
        ))}
        <circle cx={x(fim)} cy="20" r="6" fill="var(--surface)" stroke="var(--chefe)" strokeWidth="2.5" />
      </svg>
      <figcaption className="mt-1 flex justify-between text-[15px] text-muted">
        <span>{dataCurta.format(new Date(inicio))}</span>
        {esperado && esperado < fim ? <span className="text-[var(--chefe)]">devia ter voltado</span> : null}
        <span>hoje</span>
      </figcaption>
    </figure>
  );
}

export function ClienteNotificarModal({
  tenantSlug,
  clienteId,
  nome,
  telefone,
  nicho,
  onClose,
}: ClienteNotificarModalProps) {
  const { modo } = useChefes();
  const { gerar, gerando } = useGerar();
  const [mensagem, setMensagem] = useState(() => mensagemClienteSumido(nicho, nome));
  const [agora] = useState(() => Date.now());
  const [leitura, setLeitura] = useState<LeituraSumido | null>(() =>
    modo === "exemplo" ? exemplo(nome, agora) : null,
  );
  const [execucaoId, setExecucaoId] = useState<string | null>(null);

  useEffect(() => {
    if (modo !== "real") return;
    let vivo = true;
    lerSumidoAcao(tenantSlug, clienteId)
      .then((l) => {
        if (vivo) setLeitura(l);
      })
      .catch(() => {});
    return () => {
      vivo = false;
    };
  }, [modo, tenantSlug, clienteId]);

  async function escrever() {
    const r = await gerar(() => gerarWinBackAcao(tenantSlug, clienteId));
    if (r) {
      setMensagem(r.texto);
      setExecucaoId(r.execucaoId);
    }
  }

  function enviar() {
    const link = buildWhatsAppLink(telefone, mensagem);
    if (!link) {
      toast.error("Telefone inválido para abrir o WhatsApp.");
      return;
    }
    if (execucaoId) void marcarWinBackEnviadoAcao(tenantSlug, execucaoId);
    window.open(link, "_blank", "noopener,noreferrer");
    onClose();
  }

  const jaMandou = leitura?.jaMandouEm ? dataCurta.format(new Date(leitura.jaMandouEm)) : null;

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4">
      <div
        data-chefe="trato"
        className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-2xl border border-border bg-surface p-5 shadow-card sm:rounded-2xl sm:p-6"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-foreground">Chamar {nome} de volta</h2>
            <p className="mt-1 text-[15px] text-muted">A mensagem abre no seu WhatsApp para você enviar.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 text-[15px] text-muted transition-colors hover:text-foreground"
          >
            Fechar
          </button>
        </div>

        <section className="mt-4 border-y border-[var(--chefe-linha)] py-4" aria-label="Negociador Trato">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <SeloChefe id="trato" />
            <MarcaExemplo />
          </div>
          {leitura ? <ReguaSumico l={leitura} hoje={agora} /> : <div className="chefe-gerando h-[86px] rounded-lg bg-[var(--chefe-suave)]" />}
        </section>

        <div className="mt-4">
          <TextareaField
            id="mensagemWhatsApp"
            name="mensagemWhatsApp"
            label={execucaoId ? `Mensagem do Trato para ${leitura?.primeiroNome ?? nome}` : "Mensagem"}
            value={mensagem}
            onChange={(event) => setMensagem(event.target.value)}
            required={false}
          />
          {jaMandou ? (
            <p className="mt-2 text-[15px] text-muted">
              O Trato já escreveu em {jaMandou}. Ele não insiste: só tenta de novo se a pessoa responder.
            </p>
          ) : (
            <button
              type="button"
              onClick={escrever}
              disabled={gerando}
              aria-busy={gerando}
              className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-lg border border-[var(--chefe-linha)] bg-[var(--chefe-suave)] px-4 text-[15px] font-semibold text-[var(--chefe)] disabled:opacity-70"
            >
              {gerando ? (
                <span className="chefe-gerando">Escrevendo para {leitura?.primeiroNome ?? nome}…</span>
              ) : execucaoId ? (
                "Escrever outra"
              ) : (
                `Trato escreve para ${leitura?.primeiroNome ?? nome}`
              )}
            </button>
          )}
        </div>

        <div className="mt-5 flex gap-3">
          <Button type="button" onClick={enviar}>
            Abrir WhatsApp
          </Button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 rounded-lg px-4 text-[15px] font-medium text-muted transition-colors hover:text-accent"
          >
            Cancelar
          </button>
        </div>
      </div>
    </div>
  );
}
