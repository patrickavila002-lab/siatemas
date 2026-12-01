"use server";

/**
 * Gerente Rotina na Agenda: leitura em código (grátis) do histórico de
 * presença de quem está marcado no dia. Só com plano dos chefes (ou admin).
 */
import { z } from "zod";

import { requireTenantUserAction } from "@/lib/auth-guards";
import { chefesLiberados } from "@/lib/central/liberacao";
import { lerRotinaDoDia, type LeituraRotinaDia } from "@/lib/chefes/painel/rotina-agenda";

const idsSchema = z.array(z.string().trim().min(1).max(64)).max(200);

export async function rotinaDoDiaAcao(tenantSlug: string, agendamentoIds: string[]): Promise<LeituraRotinaDia | null> {
  const { session, account } = await requireTenantUserAction(tenantSlug);
  const ids = idsSchema.safeParse(agendamentoIds);
  if (!ids.success) return null;
  const pode = session.user?.role === "SUPER_ADMIN" || (await chefesLiberados(account.id));
  if (!pode) return null;
  return lerRotinaDoDia(account.id, ids.data);
}
