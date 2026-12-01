"use client";

import { marcarLinkCompartilhado } from "@/actions/tenant/negocio-pronto";
import { QrBalcao } from "@/components/tenant/divulgar/qr-balcao";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { Copy, Download, ExternalLink, MessageCircle } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

/** Mensagem pronta pros clientes (a mesma do antigo card de divulgação). */
export function mensagemDivulgacao(nomeNegocio: string, siteUrl: string) {
  return `${nomeNegocio}: agora você marca seu horário direto por aqui, sem precisar me chamar. ${siteUrl}`;
}

export function useCopiarLink(siteUrl: string, tenantSlug?: string) {
  const [copiado, setCopiado] = useState(false);
  async function copiar() {
    try {
      await navigator.clipboard.writeText(siteUrl);
      setCopiado(true);
      // Checklist "Seu negócio está X% pronto": copiar o link conta como feito.
      if (tenantSlug) void marcarLinkCompartilhado(tenantSlug);
      setTimeout(() => setCopiado(false), 2500);
    } catch {
      toast.error("Não deu pra copiar. Segure o link e copie.");
    }
  }
  return { copiado, copiar };
}

/**
 * Link e QR code: tudo pra levar cliente até o site, em painéis na ordem de
 * uso — link, arte do story, QR do balcão, bio do Instagram e WhatsApp.
 */
export function DivulgarView({
  nomeNegocio,
  siteUrl,
  slug,
  cartazHref,
  clientes = "clientes",
  tenantSlug,
}: {
  nomeNegocio: string;
  siteUrl: string;
  slug: string | null;
  cartazHref: string;
  clientes?: string;
  tenantSlug?: string;
}) {
  const { copiado, copiar } = useCopiarLink(siteUrl, tenantSlug);
  const host = siteUrl.replace(/^https?:\/\//, "");
  const arteHref = slug ? `/api/arte-story?slug=${encodeURIComponent(slug)}` : null;

  return (
    <div className="space-y-6">
      <Panel title="Seu link">
        <a
          href={siteUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="block text-2xl font-bold text-foreground [overflow-wrap:anywhere] hover:underline"
        >
          {host}
        </a>
        <p className="mt-1 text-sm text-aco">
          Seus {clientes} marcam sozinhos por esse link, 24h por dia.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button type="button" onClick={copiar} className="gap-2">
            <Copy className="size-4" aria-hidden />
            {copiado ? "Copiado ✓" : "Copiar link"}
          </Button>
          <Button href={siteUrl} variant="secondary" target="_blank" rel="noopener noreferrer" className="gap-2">
            <ExternalLink className="size-4" aria-hidden />
            Abrir site
          </Button>
        </div>
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel
          title="Arte pro story"
          action={
            arteHref ? (
              <Button href={arteHref} variant="secondary" size="sm" download={`story-${slug}.png`} className="gap-2">
                <Download className="size-4" aria-hidden />
                Baixar arte
              </Button>
            ) : null
          }
        >
          {arteHref ? (
            <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-start">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={arteHref}
                alt="Prévia da arte pro story"
                className="aspect-[9/16] w-36 shrink-0 rounded-lg border border-border object-cover"
              />
              <p className="text-sm text-aco">
                Poste no story com o link: quem vê já toca e agenda.
              </p>
            </div>
          ) : (
            <p className="text-sm text-aco">A arte aparece quando o site tiver endereço.</p>
          )}
        </Panel>

        <Panel title="QR code do balcão">
          <QrBalcao nome={nomeNegocio} siteUrl={siteUrl} cartazHref={cartazHref} />
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel
          title="Colocar na bio do Instagram"
          action={
            <Button
              href="https://www.instagram.com/accounts/edit/"
              variant="secondary"
              size="sm"
              target="_blank"
              rel="noopener noreferrer"
            >
              Abrir Instagram
            </Button>
          }
        >
          <ol className="list-decimal space-y-1.5 pl-5 text-sm text-aco">
            <li>
              No Instagram, toque em <strong className="text-foreground">Editar perfil</strong>.
            </li>
            <li>
              Toque em <strong className="text-foreground">Links</strong> →{" "}
              <strong className="text-foreground">Adicionar link externo</strong>.
            </li>
            <li>Cole o seu link e salve. Quem visita seu perfil já agenda.</li>
          </ol>
        </Panel>

        <Panel
          title="Mandar pros clientes"
          action={
            <Button
              href={`https://wa.me/?text=${encodeURIComponent(mensagemDivulgacao(nomeNegocio, siteUrl))}`}
              variant="secondary"
              size="sm"
              target="_blank"
              rel="noopener noreferrer"
              className="gap-2"
            >
              <MessageCircle className="size-4" aria-hidden />
              Mandar no WhatsApp
            </Button>
          }
        >
          <p className="text-sm text-aco">
            Pare de mandar print de horário e de marcar, desmarcar e remarcar no WhatsApp.
            Mande o link uma vez e deixe cada um escolher o horário.
          </p>
        </Panel>
      </div>
    </div>
  );
}
