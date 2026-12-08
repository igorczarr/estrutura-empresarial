import { formatCents } from "@/core/modules/finance/money";
import { cn } from "./cn";

export interface MoneyDisplayProps {
  amountCents: bigint | number;
  currency?: string;
  className?: string;
}

export function MoneyDisplay({
  amountCents,
  currency = "BRL",
  className,
}: MoneyDisplayProps) {
  return (
    <span className={cn("font-mono tabular-nums tracking-tight", className)}>
      {formatCents(amountCents, currency)}
    </span>
  );
}
