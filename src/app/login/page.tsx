import { getPlatformConfig } from "@/lib/platform-config";
import { caminhoInternoSeguro } from "@/lib/redirect-interno";
import { getSiteBrandLogos } from "@/lib/site-config";
import type { Metadata } from "next";
import LoginClient from "./login-client";

export const metadata: Metadata = {
  title: "Entrar | Vellum IA",
  description: "Entre na sua conta Vellum IA: a agenda, os clientes e o financeiro do seu negócio.",
  alternates: { canonical: "/login" },
};

type Props = { searchParams: Promise<{ modo?: string; redirect?: string }> };

export default async function LoginPage({ searchParams }: Props) {
  const [{ diasTrial }, logos, { modo, redirect }] = await Promise.all([
    getPlatformConfig(),
    getSiteBrandLogos(),
    searchParams,
  ]);
  return (
    <LoginClient
      diasTrial={diasTrial}
      logo={logos.logoTextoPreto}
      painelInicial={modo === "criar" ? "criar" : "login"}
      destino={caminhoInternoSeguro(redirect)}
    />
  );
}
