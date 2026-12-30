import { describe, expect, it } from "bun:test";
import {
    auctionEndedEntry,
    bidPlacedEntry,
    decidedEntry,
} from "@/features/auctions/__builders__/activity-entries.builder";
import { HOUR, NOW } from "@/features/auctions/__builders__/auction-times";
import { foldActivity } from "@/features/auctions/__builders__/fold-activity";
import type { ActivityEntry } from "@/features/auctions/model/activity/activity-entry";
import { applyActivityMessage } from "@/features/auctions/model/activity/apply-activity-message";
import { listShownSkins } from "@/features/auctions/model/live/list-shown-skins";
import { countFinishingAuctions } from "@/features/auctions/model/pause/count-finishing-auctions";

const directPurchase = decidedEntry("approved", { isAuction: false, endsAt: null });

const count = (...entries: Array<ActivityEntry>) =>
    countFinishingAuctions(listShownSkins({ activity: foldActivity(entries), moments: [] }).auctions);

describe("countFinishingAuctions", () => {
    it.each([
        ["an auction the bot matched", [decidedEntry("approved")], 1],
        ["an auction with our bid but no known end", [directPurchase, bidPlacedEntry({ endsAt: null })], 1],
        ["no direct purchase", [directPurchase], 0],
        ["no auction that ended", [decidedEntry("approved"), auctionEndedEntry("won")], 0],
    ])("Should count %s", (_what, entries, expected) => {
        expect(count(...entries)).toBe(expected);
    });

    it("Should stop counting an abandoned auction while only heartbeats arrive", () => {
        const matched = foldActivity([decidedEntry("approved")]);

        const later = applyActivityMessage(matched, { name: "heartbeat", now: NOW + HOUR });

        expect(later?.skins).toEqual([]);
    });

    it("Should change nothing on a heartbeat while the auction runs", () => {
        const matched = foldActivity([decidedEntry("approved")]);

        const later = applyActivityMessage(matched, { name: "heartbeat", now: NOW });

        expect(later).toBe(matched);
    });
});
