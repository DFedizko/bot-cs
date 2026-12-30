import type { PresentState } from "@/features/auctions/model/activity/present-state";
import { MINUTE, NOW, STARTED_AT } from "./auction-times";

export const presentStateBuilder = (overrides: Partial<PresentState> = {}): PresentState => ({
    now: NOW,
    startedAt: STARTED_AT,
    connection: { isConnected: true, since: STARTED_AT, attempt: null },
    bidding: { paused: false, since: null },
    skins: [],
    finished: [],
    today: { won: 0, lost: 0, left: 0, sold: 0, lostAndLeftSince: STARTED_AT },
    quiet: { lastMatchAt: null, checkedItems: 0, checkedSince: NOW - 60 * MINUTE },
    entries: [],
    ...overrides,
});
