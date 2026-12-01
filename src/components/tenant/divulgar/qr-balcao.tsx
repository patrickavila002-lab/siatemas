"use client";

import { Button } from "@/components/ui/button";
import { Download, Printer } from "lucide-react";
import QRCode from "qrcode";
import { useEffect, useState } from "react";

/** QR code do balcão: o cliente aponta a câmera e cai direto no site. */
export function QrBalcao({
  nome,
  siteUrl,
  cartazHref,
}: {
  nome: string;
  siteUrl: string;
  cartazHref: string;
}) {
  const [qr, setQr] = useState<string | null>(null);

  useEffect(() => {
    QRCode.toDataURL(siteUrl, { width: 1024, margin: 2, errorCorrectionLevel: "M" })
      .then(setQr)
      .catch(() => setQr(null));
  }, [siteUrl]);

  const nomeArquivo = `qr-code-${nome
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")}.png`;

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-start">
      <div className="size-44 shrink-0 overflow-hidden rounded-lg border border-border bg-white p-2">
        {qr ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={qr} alt={`QR code para ${siteUrl}`} className="size-full" />
        ) : null}
      </div>
      <div className="flex min-w-0 flex-col gap-3 self-stretch">
        <p className="text-sm text-aco">
          O cliente aponta a câmera e cai direto no seu site para marcar horário.
        </p>
        <p className="break-all text-sm text-foreground">{siteUrl}</p>
        <div className="flex flex-wrap gap-2">
          <a
            href={qr ?? undefined}
            download={nomeArquivo}
            aria-disabled={!qr}
            className="btn-secundario inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 text-sm font-medium text-foreground hover:bg-[color-mix(in_srgb,var(--foreground)_5%,var(--surface))]"
          >
            <Download className="size-4" aria-hidden />
            Baixar QR
          </a>
          <Button href={cartazHref} variant="secondary" size="sm" target="_blank" rel="noopener noreferrer" className="h-10 gap-2 px-4">
            <Printer className="size-4" aria-hidden />
            Imprimir cartaz
          </Button>
        </div>
      </div>
    </div>
  );
}
