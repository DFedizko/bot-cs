import { describe, expect, it } from "bun:test";
import {
    auctionEndedEntry,
    bidPlacedEntry,
    bidRefusedEntry,
    decidedEntry,
    highestBidEntry,
    tradeEntry,
} from "@/features/auctions/__builders__/activity-entries.builder";
import { MINUTE, NOW } from "@/features/auctions/__builders__/auction-times";
import { foldActivity } from "@/features/auctions/__builders__/fold-activity";
import type { ActivityEntry } from "@/features/auctions/model/activity/activity-entry";
import { toCardState } from "@/features/auctions/model/card/to-card-state";
import { toCardTime } from "@/features/auctions/model/card/to-card-time";
import { toGauge } from "@/features/auctions/model/card/to-gauge";
import { toPriceNote } from "@/features/auctions/model/card/to-price-note";

const LIVE = { moment: null, isStale: false };
const matched = decidedEntry("approved");
const leading = highestBidEntry("leading", { highestBidCents: 19_240 });

const skinAfter = (...entries: Array<ActivityEntry>) => foldActivity(entries).skins[0];

describe("toCardState", () => {
    it.each([
        ["Match found", [matched]],
        ["Bid placed", [matched, bidPlacedEntry()]],
        ["Leading", [matched, leading]],
        ["Outbid", [matched, highestBidEntry("outbid")]],
        ["Bid refused", [matched, bidRefusedEntry()]],
        ["Counter bid", [matched, bidPlacedEntry(), highestBidEntry("outbid"), bidPlacedEntry({ priceCents: 18_270 })]],
        ["Waiting", [matched, auctionEndedEntry("won"), tradeEntry("awaiting_offer")]],
        ["Money held", [tradeEntry("held")]],
    ])("Should say %s", (label, entries) => {
        const state = toCardState(skinAfter(...entries), LIVE);

        expect(state.label).toBe(label);
    });

    it("Should speak of the past when the connection is lost", () => {
        const state = toCardState(skinAfter(matched, leading), { moment: null, isStale: true });

        expect(state).toEqual({ icon: "waiting", label: "Was leading", tone: "quiet" });
    });
});

describe("toPriceNote", () => {
    it.each([
        ["opening price", [matched]],
        ["−10.3% vs rec.", [matched, leading]],
        ["no rec. price", [{ ...matched, recommendedPriceCents: null }, leading]],
        ["balance too low", [matched, bidRefusedEntry()]],
        ["paid", [matched, auctionEndedEntry("won"), tradeEntry("awaiting_offer")]],
        ["asking price", [tradeEntry("listed", { priceCents: 20_000 })]],
        ["price not known", [tradeEntry("listed")]],
    ])("Should say %s", (expected, entries) => {
        const note = toPriceNote(skinAfter(...entries), false);

        expect(note).toBe(expected);
    });

    it("Should say whose the last known bid is when the connection is lost", () => {
        const note = toPriceNote(skinAfter(matched, leading), true);

        expect(note).toBe("our bid");
    });
});

describe("toGauge", () => {
    it("Should say how far the price is from our maximum", () => {
        const gauge = toGauge(skinAfter(matched, leading));

        expect(gauge).toMatchObject({ room: "15.67 to go", max: "max 208.07" });
        expect(gauge?.fill).toBeCloseTo(57.7, 1);
    });

    it("Should say when the price passed our maximum", () => {
        const gauge = toGauge(skinAfter(matched, highestBidEntry("outbid", { highestBidCents: 21_000 })));

        expect(gauge).toEqual({ fill: 100, room: "1.93 over", max: "max 208.07" });
    });

    it("Should show no gauge without a maximum", () => {
        const gauge = toGauge(skinAfter(tradeEntry("listed", { priceCents: 20_000 })));

        expect(gauge).toBeNull();
    });
});

describe("toCardTime", () => {
    it("Should count down to the end of the auction", () => {
        const time = toCardTime(skinAfter(matched));

        expect(time).toEqual({ kind: "countdown", from: NOW, to: NOW + 2 * MINUTE, label: "left", isAuction: true });
    });

    it("Should say when the end isn't given", () => {
        const time = toCardTime(skinAfter({ ...matched, endsAt: null }));

        expect(time).toEqual({ kind: "unknown", label: "end not given" });
    });

    it("Should count down to a trade's deadline, or up without one", () => {
        const withDeadline = toCardTime(skinAfter(tradeEntry("buyer_found", { until: NOW + MINUTE })));
        const without = toCardTime(skinAfter(tradeEntry("awaiting_offer")));

        expect(withDeadline).toMatchObject({ kind: "countdown", to: NOW + MINUTE, label: "to send" });
        expect(without).toEqual({ kind: "elapsed", since: NOW, label: "waiting" });
    });

    it("Should say when a skin was bought", () => {
        const time = toCardTime(skinAfter(tradeEntry("bought")));

        expect(time).toEqual({ kind: "moment", at: NOW, label: "bought at" });
    });
});
