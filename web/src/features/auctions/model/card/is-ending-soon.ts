import type { CardTime } from "./to-card-time";

const SOON_MS = 10_000;

export const isEndingSoon = (time: CardTime, now: number): boolean =>
    time.kind === "countdown" && time.isAuction && time.to - now <= SOON_MS;
