import { COIN_CENTS_PER_COIN } from "./coin-cents-per-coin";

export const coinCentsToWholeCoins = (coinCents: number) => Math.round(coinCents / COIN_CENTS_PER_COIN);
