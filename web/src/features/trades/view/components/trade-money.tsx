import { cn } from "@/shared/lib/cn";
import type { FormattedMoney } from "@/shared/model/currency/formatted-money";
import { MoneyAmount } from "@/shared/ui/components/money-amount";
import type { ValueTone } from "@/shared/model/tone/value-tone";
import { NoValue } from "./no-value";
import { TONE_CLASSES } from "@/shared/ui/components/tone-classes";

type TradeMoneyProps = { money: FormattedMoney | null; tone?: ValueTone | null };

export function TradeMoney({ money, tone = null }: TradeMoneyProps) {
    if (!money) return <NoValue />;
    return <MoneyAmount money={money} className={cn("font-mono", tone && TONE_CLASSES[tone])} />;
}
