import { COIN_CURRENCY } from "@/shared/model/currency/coin-currency";
import { formatAmount } from "@/shared/model/currency/format-amount";

export const formatCoins = (cents: number): string => formatAmount(cents, COIN_CURRENCY);
