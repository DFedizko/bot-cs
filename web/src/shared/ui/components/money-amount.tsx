import { Coins } from "lucide-react";
import type { ComponentProps } from "react";
import { cn } from "@/shared/lib/cn";
import type { FormattedMoney } from "@/shared/model/currency/formatted-money";

type MoneyAmountProps = ComponentProps<"span"> & { money: FormattedMoney };

const COIN_STROKE = 2;

export function MoneyAmount({ money, className, ...props }: MoneyAmountProps) {
    return (
        <span className={cn("inline-flex items-center gap-1", className)} {...props}>
            {money.coin && (
                <Coins aria-hidden className="size-3 shrink-0 text-rarity-contraband" strokeWidth={COIN_STROKE} />
            )}
            {money.text}
        </span>
    );
}
