import type { FinishedSkin } from "../activity/finished-skin";
import type { CardState } from "./card-state";
import { formatCoins } from "./format-coins";
import { formatProfit } from "./format-profit";
import { STEP_STATES } from "./step-states";

export type FinishedResult = { state: CardState; amount: string; isProfit: boolean };

const NO_PRICE = "no price";
const PROFIT_NOT_KNOWN = "profit not known";

export function toFinishedResult({ result, priceCents, profitCents }: FinishedSkin): FinishedResult {
    const state = STEP_STATES[result];
    if (result !== "credited")
        return { state, amount: priceCents === null ? NO_PRICE : formatCoins(priceCents), isProfit: false };
    if (profitCents === null) return { state, amount: PROFIT_NOT_KNOWN, isProfit: false };
    return { state, amount: formatProfit(profitCents), isProfit: profitCents > 0 };
}
