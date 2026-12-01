import type { LucideProps } from "lucide-react";
import { Bath, Scissors, Sparkles } from "lucide-react";

/**
 * Ícone do atendimento por nicho (mesmo mapa de `iconeAtendimentoDoNicho`):
 * tesoura só na barbearia, banho no pet shop, brilho na estética.
 */
export function IconeAtendimento({
  nicho,
  ...props
}: LucideProps & { nicho?: string | null }) {
  if (nicho === "PETSHOP") return <Bath {...props} />;
  if (nicho === "ESTETICA") return <Sparkles {...props} />;
  return <Scissors {...props} />;
}
