import { requireClientAdmin } from "@/lib/auth-guards";
import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: { default: "Vellum IA — Minha conta", template: "Vellum IA — %s" },
};

export default async function ContaLayout({ children }: { children: ReactNode }) {
  await requireClientAdmin("/conta");
  return children;
}
