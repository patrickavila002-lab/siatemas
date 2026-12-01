import { AdminSidebar } from "@/components/layout/admin-sidebar";
import { AdminTopHeader } from "@/components/layout/admin-top-header";
import { PanelThemeApplier } from "@/components/tenant/panel-theme-applier";
import { carregarNotificacoesAdmin } from "@/lib/admin-notificacoes";
import { requireSuperAdmin } from "@/lib/auth-guards";
import { resolveTemaPanel } from "@/lib/panel-theme";
import { prisma } from "@/lib/prisma";
import { recursosLigados } from "@/lib/recursos";
import type { ReactNode } from "react";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const session = await requireSuperAdmin();

  const [saquesPendentes, chamadosAbertos, user, notificacoes, recursos] = await Promise.all([
    prisma.saque.count({ where: { status: "SOLICITADO" } }),
    prisma.chamado.count({
      where: { status: { in: ["ABERTO", "EM_ATENDIMENTO"] } },
    }),
    prisma.user.findUnique({
      where: { id: session.user.id },
      select: { temaPanel: true, temaEscuro: true },
    }),
    carregarNotificacoesAdmin(session.user.id ?? ""),
    recursosLigados(),
  ]);

  const temaPanel = resolveTemaPanel(user?.temaPanel, user?.temaEscuro);

  return (
    <div
      className="admin-panel-root flex h-screen overflow-hidden bg-background"
      data-theme={temaPanel}
    >
      <PanelThemeApplier temaPanel={temaPanel} />
      <AdminSidebar saquesPendentes={saquesPendentes} chamadosAbertos={chamadosAbertos} recursos={recursos} />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <AdminTopHeader
          userNome={session.user.name ?? "Admin"}
          userEmail={session.user.email ?? ""}
          notificacoes={notificacoes}
          temaPanel={temaPanel}
        />

        <main className="flex-1 overflow-y-auto">
          <div className="container-page max-w-7xl py-10">{children}</div>
        </main>
      </div>
    </div>
  );
}
