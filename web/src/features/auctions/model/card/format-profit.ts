import { formatCoins } from "./format-coins";

const MINUS = "−";
const PLUS = "+";

export const formatProfit = (cents: number): string => `${cents < 0 ? MINUS : PLUS}${formatCoins(Math.abs(cents))}`;
