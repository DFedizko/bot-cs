import type { ComponentProps } from "react";
import { cn } from "@/shared/lib/cn";
import type { FormattedMoney } from "@/shared/model/currency/formatted-money";
import { CoinMark } from "./coin-mark";

type MoneyAmountProps = ComponentProps<"span"> & { money: FormattedMoney };

export function MoneyAmount({ money, className, ...props }: MoneyAmountProps) {
    return (
        <span className={cn("inline-flex items-center gap-1", className)} {...props}>
            {money.coin && <CoinMark />}
            {money.text}
        </span>
    );
}
