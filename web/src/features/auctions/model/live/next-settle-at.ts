import type { LivePage } from "./live-page";

export function nextSettleAt({ moments, playing }: LivePage): number | null {
    const ends = [...moments, ...(playing ? [playing] : [])].map(({ endsAt }) => endsAt);
    return ends.length > 0 ? Math.min(...ends) : null;
}
