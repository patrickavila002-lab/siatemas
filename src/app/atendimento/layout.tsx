import { StaffPlataformaChat } from "@/components/staff/staff-plataforma-chat";
import { StaffPanelShell } from "@/components/layout/staff-panel-shell";
import { prisma } from "@/lib/prisma";
import type { ReactNode } from "react";

export default async function AtendimentoLayout({
  children,
}: {
  children: ReactNode;
}) {
  const totalAbertos = await prisma.chamado.count({
    where: {
      areaDestino: "SUPORTE",
      status: {
        in: [
          "ABERTO",
          "EM_ATENDIMENTO",
          "AGUARDANDO_CLIENTE",
          "AGUARDANDO_INTERNO",
        ],
      },
    },
  });

  return (
    <StaffPanelShell cargoPermitido="SUPORTE" badgePrimeiroItem={totalAbertos}>
      <div className="relative min-h-full">
        {children}
        <StaffPlataformaChat nomePainel="Suporte" />
      </div>
    </StaffPanelShell>
  );
}
