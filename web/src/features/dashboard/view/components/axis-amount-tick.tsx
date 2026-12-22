import { CoinMark } from "@/shared/ui/components/coin-mark";
import type { Currency } from "@/shared/model/currency/currency";
import { COIN_CURRENCY } from "@/shared/model/currency/coin-currency";
import { formatAxisAmount } from "../../model/format-axis-amount";

const TICK_HEIGHT = 16;
const HALF = 2;
const LABEL_GAP = 8;

type AxisAmountTickProps = {
    currency: Currency;
    width: number;
    x?: number;
    y?: number;
    payload?: { value: number };
};

export function AxisAmountTick({ currency, width, x = 0, y = 0, payload }: AxisAmountTickProps) {
    return (
        <foreignObject x={x - width} y={y - TICK_HEIGHT / HALF} width={width - LABEL_GAP} height={TICK_HEIGHT}>
            <span className="flex h-full items-center justify-end gap-1 text-key text-faint">
                {currency === COIN_CURRENCY && <CoinMark />}
                {formatAxisAmount(payload?.value ?? 0, currency)}
            </span>
        </foreignObject>
    );
}
