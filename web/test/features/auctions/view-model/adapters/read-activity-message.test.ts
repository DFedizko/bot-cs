import { describe, expect, it } from "bun:test";
import {
    auctionEndedEntry,
    bidPlacedEntry,
    bidRefusedEntry,
    connectionEntry,
    decidedEntry,
    highestBidEntry,
    pauseEntry,
    seenEntry,
    tradeEntry,
} from "@/features/auctions/__builders__/activity-entries.builder";
import { NOW } from "@/features/auctions/__builders__/auction-times";
import { foldActivity } from "@/features/auctions/__builders__/fold-activity";
import { presentStateBuilder } from "@/features/auctions/__builders__/present-state.builder";
import { readActivityMessage } from "@/features/auctions/view-model/adapters/read-activity-message";

const ID = "run-7";
const ENTRIES = [
    decidedEntry("approved"),
    decidedEntry("rejected", { details: null, seller: null, endsAt: null }),
    bidPlacedEntry(),
    bidRefusedEntry(),
    highestBidEntry("outbid"),
    auctionEndedEntry("lost", { priceCents: null }),
    tradeEntry("held", { until: NOW }),
    seenEntry(),
    connectionEntry("offline", { attempt: 2 }),
    pauseEntry("bidding_paused"),
    pauseEntry("bidding_resumed"),
];

const read = (name: string, data: unknown) => readActivityMessage({ id: ID, name, data: JSON.stringify(data) });

describe("readActivityMessage", () => {
    it.each(ENTRIES)("Should read a $kind entry with the id of its message", (entry) => {
        const message = read(entry.kind, entry);

        expect(message).toEqual({ name: "entry", entry: { ...entry, id: ID } });
    });

    it("Should read the present state", () => {
        const { skins, finished } = foldActivity([
            decidedEntry("approved"),
            decidedEntry("approved", { itemId: "700000002" }),
            auctionEndedEntry("left"),
        ]);
        const state = presentStateBuilder({ skins, finished, entries: [{ ...seenEntry(), id: ID }] });

        const message = read("state", state);

        expect(message).toEqual({ name: "state", state });
    });

    it("Should read the bot's time from a heartbeat", () => {
        const message = read("heartbeat", { now: NOW });

        expect(message).toEqual({ name: "heartbeat", now: NOW });
    });

    it("Should leave out of the present state only what it can't read", () => {
        const { skins } = foldActivity([decidedEntry("approved")]);
        const known = { ...seenEntry(), id: ID };

        const message = read("state", {
            ...presentStateBuilder(),
            skins: [...skins, { ...skins[0], ladder: null }],
            finished: [{ itemId: 3 }],
            entries: [known, { ...known, kind: "teleported" }],
        });

        expect(message).toEqual({ name: "state", state: presentStateBuilder({ skins, entries: [known] }) });
    });

    it.each([
        ["an unknown name", "teleported", { ...seenEntry(), kind: "teleported" }],
        ["a missing amount", "bid_placed", { ...bidPlacedEntry(), priceCents: undefined }],
        ["an amount that isn't a number", "bid_placed", { ...bidPlacedEntry(), priceCents: "17460" }],
        ["an unknown reason", "bid_refused", { ...bidRefusedEntry(), reason: "bad_mood" }],
        ["a kind that isn't its name", "leading", highestBidEntry("outbid")],
        ["a state without its totals", "state", { ...presentStateBuilder(), today: null }],
        ["a state that doesn't say if bidding is paused", "state", { ...presentStateBuilder(), bidding: undefined }],
        ["a heartbeat without a time", "heartbeat", {}],
        ["no object at all", "seen", null],
    ])("Should ignore a message with %s", (_problem, name, data) => {
        const message = read(name, data);

        expect(message).toBeNull();
    });

    it("Should ignore a message that isn't JSON", () => {
        const message = readActivityMessage({ id: ID, name: "seen", data: "{oops" });

        expect(message).toBeNull();
    });
});
