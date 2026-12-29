import type { SkinInProgress } from "../activity/skin-in-progress";
import { formatCoins } from "./format-coins";
import { isAuctionRunning } from "./is-auction-running";
import { priceOf } from "./price-of";

export type Gauge = { fill: number; room: string; max: string };

const FULL = 100;
const EMPTY = 0;

const scaleStart = ({ openingPriceCents }: SkinInProgress, maxCents: number) =>
    Math.min(openingPriceCents ?? EMPTY, maxCents);

export function toGauge(skin: SkinInProgress): Gauge | null {
    const { maxCents } = skin;
    const priceCents = priceOf(skin);
    if (maxCents === null || priceCents === null) return null;
    const room = maxCents - priceCents;
    const start = scaleStart(skin, maxCents);
    const share = maxCents === start ? FULL : ((priceCents - start) / (maxCents - start)) * FULL;
    const spare = isAuctionRunning(skin) ? "to go" : "under";
    return {
        fill: Math.max(EMPTY, Math.min(FULL, share)),
        room: `${formatCoins(Math.abs(room))} ${room < 0 ? "over" : spare}`,
        max: `max ${formatCoins(maxCents)}`,
    };
}
