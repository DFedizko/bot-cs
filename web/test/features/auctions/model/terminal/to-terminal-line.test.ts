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
import { STEPS_IN_ORDER } from "@/features/auctions/model/activity/skin-step";
import type { TradeStepName } from "@/features/auctions/model/activity/skin-step";
import { toTerminalLine } from "@/features/auctions/model/terminal/to-terminal-line";

const NAME = "AK-47 | Vulcan";
const TRADE_STEPS = [...STEPS_IN_ORDER.receiving.slice(1), ...STEPS_IN_ORDER.selling] as Array<TradeStepName>;

const read = (entry: Parameters<typeof toTerminalLine>[0]) => {
    const { tag, text, value } = toTerminalLine(entry);
    return [tag, text, value];
};

describe("toTerminalLine", () => {
    it.each([
        [seenEntry({ count: 1, latestName: "P250 | Sand Dune (Field-Tested)" }), ["seen", "P250 | Sand Dune", ""]],
        [
            seenEntry({ count: 4, latestName: "P250 | Sand Dune (Field-Tested)" }),
            ["seen", "P250 | Sand Dune", "+3 more"],
        ],
        [connectionEntry("online"), ["online", "Marketplace connected", ""]],
        [connectionEntry("offline", { attempt: 3 }), ["lost", "Marketplace not answering", "try 3"]],
        [pauseEntry("bidding_paused"), ["pause", "Bidding paused", ""]],
        [pauseEntry("bidding_resumed"), ["resume", "Bidding resumed", ""]],
        [decidedEntry("approved"), ["match", NAME, "171.00"]],
        [
            decidedEntry("rejected", { priceCents: 21_600, maxCents: 20_000, overMaxCents: 1_600 }),
            ["skip", NAME, "+8.0%"],
        ],
        [decidedEntry("skipped", { overMaxCents: 0 }), ["skip", NAME, ""]],
        [bidPlacedEntry(), ["bid", NAME, "174.60"]],
        [bidRefusedEntry(), ["refuse", NAME, "balance too low"]],
        [highestBidEntry("leading", { highestBidCents: 19_240 }), ["lead", NAME, "192.40"]],
        [highestBidEntry("outbid", { highestBidCents: 18_860 }), ["outbid", NAME, "188.60"]],
        [auctionEndedEntry("won"), ["won", NAME, "182.70"]],
        [auctionEndedEntry("lost"), ["missed", NAME, "182.70"]],
        [auctionEndedEntry("left", { priceCents: null }), ["left", NAME, "no price"]],
        [auctionEndedEntry("not_joined"), ["pass", NAME, "not joined"]],
        [tradeEntry("awaiting_offer"), ["offer", NAME, "waiting"]],
        [tradeEntry("credited", { profitCents: 710 }), ["sold", NAME, "+7.10"]],
        [tradeEntry("credited", { profitCents: null, priceCents: 20_000 }), ["sold", NAME, "200.00"]],
    ])("Should write %p in plain words", (entry, expected) => {
        const line = read(entry);

        expect(line).toEqual(expected);
    });

    it.each(TRADE_STEPS)("Should have words for the trade step %s", (step) => {
        const { tag, text } = toTerminalLine(tradeEntry(step));

        expect(tag).not.toBe("");
        expect(text).toBe(NAME);
    });
});
