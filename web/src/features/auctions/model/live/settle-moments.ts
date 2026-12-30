import type { LivePage, PlayingMotion } from "./live-page";
import type { Moment } from "./moment";
import { MOTION_DURATIONS } from "./motion-durations";

const startMotion = ({ entryId, itemId, action }: Moment, now: number): PlayingMotion => ({
    entryId,
    itemId,
    action,
    endsAt: now + MOTION_DURATIONS[action],
});

export function settleMoments(page: LivePage, now: number): LivePage {
    const lasting = page.moments.filter(({ endsAt }) => endsAt > now);
    const moments = lasting.length === page.moments.length ? page.moments : lasting;
    if (page.playing && page.playing.endsAt > now) return { ...page, moments };
    const next = moments.find(({ isWaitingItsTurn }) => isWaitingItsTurn);
    if (!next) return { ...page, moments, playing: null };
    return {
        ...page,
        moments: moments.map((moment) => (moment === next ? { ...moment, isWaitingItsTurn: false } : moment)),
        playing: startMotion(next, now),
    };
}
