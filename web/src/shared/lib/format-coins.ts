import { COIN_CENTS_PER_COIN } from "@/shared/model/coin/coin-cents-per-coin";

const COIN_FORMAT = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const formatCoins = (cents: number) => COIN_FORMAT.format(cents / COIN_CENTS_PER_COIN);
