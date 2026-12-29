import type { SkinInProgress } from "../activity/skin-in-progress";
import { formatCoins } from "./format-coins";
import { priceOf } from "./price-of";

export type Room = { amount: string; note: string };

export function toRoom(skin: SkinInProgress): Room | null {
    const priceCents = priceOf(skin);
    if (skin.maxCents === null || priceCents === null) return null;
    const room = skin.maxCents - priceCents;
    return { amount: formatCoins(Math.abs(room)), note: room < 0 ? "above our maximum" : "below our maximum" };
}
