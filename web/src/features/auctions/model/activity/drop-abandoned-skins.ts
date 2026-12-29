import type { SkinInProgress } from "./skin-in-progress";

const MINUTE_MS = 60_000;
const UNTOLD_END_MS = 10 * MINUTE_MS;

const isAbandoned = ({ stage, step, endsAt, firstSeenAt }: SkinInProgress, now: number) => {
    if (stage !== "bidding") return false;
    if (endsAt !== null) return now - endsAt > UNTOLD_END_MS;
    return step === "approved" && now - firstSeenAt > MINUTE_MS;
};

export function dropAbandonedSkins(skins: ReadonlyArray<SkinInProgress>, now: number): ReadonlyArray<SkinInProgress> {
    return skins.some((skin) => isAbandoned(skin, now)) ? skins.filter((skin) => !isAbandoned(skin, now)) : skins;
}
