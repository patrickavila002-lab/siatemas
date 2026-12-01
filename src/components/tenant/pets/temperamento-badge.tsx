import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/cn";
import {
  TEMPERAMENTO_BADGE_CLASS,
  isTemperamentoPet,
  labelTemperamento,
} from "@/lib/petshop";

export function TemperamentoBadge({
  temperamento,
}: {
  temperamento: string | null | undefined;
}) {
  if (!isTemperamentoPet(temperamento)) return null;

  return (
    <Badge
      className={cn("text-xs font-medium", TEMPERAMENTO_BADGE_CLASS[temperamento])}
    >
      {labelTemperamento(temperamento)}
    </Badge>
  );
}
