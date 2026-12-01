import { COIN_CENTS_PER_COIN } from "./coin-cents-per-coin";

export const coinCentsToWholeCoins = (coinCents: number) => Math.ceil(coinCents / COIN_CENTS_PER_COIN);
