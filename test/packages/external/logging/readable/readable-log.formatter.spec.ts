import { ReadableLogFormatter } from "@/packages/external/logging/readable/readable-log.formatter";
import {
    AUCTION_ID,
    ITEM_NAME,
    LINE_CLOCK,
    TRADE_ID,
    auctionFinishedLine,
    auctionLeftLine,
    bidPlacedLine,
    itemApprovedLine,
    logLine,
} from "./__mocks__/log-lines.mock";

const MAX_COLUMNS = 120;
const COLUMN_GAP = /\s{2,}/;
const INTERNAL_VALUES = /bot-cs|trace-1|span-|place_bid|\b42\b|info/;

let formatter: ReadableLogFormatter;

const columnsOf = (text: string): string[] => text.split(COLUMN_GAP);

describe("ReadableLogFormatter", () => {
    beforeEach(() => {
        formatter = new ReadableLogFormatter({ colors: false, root: "/bot" });
    });

    describe("Auction", () => {
        it("Should say the event, the item and the price of an approved item", () => {
            const text = formatter.format(itemApprovedLine());

            expect(columnsOf(text).slice(0, 3)).toEqual([`${LINE_CLOCK} ✓ ITEM APPROVED`, ITEM_NAME, "0.90"]);
        });

        it("Should remember the item's name for the lines that only carry its id", () => {
            formatter.format(itemApprovedLine());

            const text = formatter.format(bidPlacedLine());

            expect(columnsOf(text).slice(0, 3)).toEqual([`${LINE_CLOCK} ✓ BID PLACED`, ITEM_NAME, "0.90"]);
        });

        it("Should show the id when the item's name is unknown", () => {
            const text = formatter.format(bidPlacedLine());

            expect(columnsOf(text)[1]).toBe(`deposit ${AUCTION_ID}`);
        });

        it("Should say why the bot left with the max that stopped it", () => {
            formatter.format(itemApprovedLine());

            const text = formatter.format(auctionLeftLine());

            expect(columnsOf(text).slice(2, 4)).toEqual([ITEM_NAME, "next bid above max 0.89"]);
        });

        it("Should not mix the max into a reason that isn't about it", () => {
            const text = formatter.format(auctionLeftLine({ reason: "auction_ended" }));

            expect(columnsOf(text)[3]).toBe("auction ended");
        });

        it.each([
            ["won", "✓ AUCTION WON"],
            ["lost", "AUCTION LOST"],
        ])("Should say in the event's name that the auction was %s", (outcome, label) => {
            const text = formatter.format(auctionFinishedLine(outcome));

            expect([text.includes(label), text.includes("outcome")]).toEqual([true, false]);
        });

        it("Should show the final bid and how long the auction took", () => {
            const text = formatter.format(auctionFinishedLine("won"));

            expect([text.includes("highest bid 1.36"), text.includes("duration 1m 41s")]).toEqual([true, true]);
        });

        it("Should show the bids of the summary as coins", () => {
            const text = formatter.format(logLine({ event: "auction.summed_up", bids: { count: 1, values: [136] } }));

            expect(text).toContain("bids count 1, values 1.36");
        });
    });

    describe("Delivery", () => {
        it("Should remember the item's name by its trade", () => {
            formatter.format(logLine({ event: "delivery.started", tradeId: TRADE_ID, itemName: ITEM_NAME }));

            const text = formatter.format(logLine({ event: "delivery.received", tradeId: TRADE_ID }));

            expect(columnsOf(text).slice(0, 2)).toEqual([`${LINE_CLOCK} ✓ DELIVERY RECEIVED`, ITEM_NAME]);
        });
    });

    describe("Any other event", () => {
        it("Should write an event it has never seen as words and fields", () => {
            const text = formatter.format(
                logLine({ event: "stock.level_checked", shelfCode: "A-7", waitMs: 1500, soldCents: 1234, units: 1234 }),
            );

            expect(columnsOf(text)).toEqual([
                `${LINE_CLOCK}`,
                "STOCK LEVEL CHECKED",
                "12.34",
                "shelf code A-7 · wait 1.5s · units 1234",
            ]);
        });

        it("Should hide the internal fields", () => {
            const text = formatter.format(bidPlacedLine({ pid: 1, hostname: "machine" }));

            expect(text).not.toMatch(INTERNAL_VALUES);
        });

        it("Should show a time as a local clock", () => {
            const text = formatter.format(bidPlacedLine());

            expect(text).toContain("ends at 13:03:21");
        });

        it("Should shorten long lists", () => {
            const text = formatter.format(logLine({ event: "stock.listed", shelves: ["a", "b", "c", "d", "e"] }));

            expect(text).toContain("shelves a, b, c, +2 more");
        });

        it("Should shorten nested data", () => {
            const nested = { first: { second: { third: "deep" } } };

            const text = formatter.format(logLine({ event: "stock.listed", nested }));

            expect(text).toContain("nested first {…}");
        });

        it("Should not guess money inside a payload the bot doesn't define", () => {
            const text = formatter.format(logLine({ event: "csgoempire.raw_event", payload: { price: 90, size: 4 } }));

            expect(text).toContain("payload price 90, size 4");
        });

        it("Should leave empty fields out", () => {
            const text = formatter.format(
                logLine({ event: "stock.listed", gone: null, none: [], nothing: {}, blank: "" }),
            );

            expect(text).toBe(`${LINE_CLOCK}   STOCK LISTED`);
        });

        it("Should keep a line within a 120-column terminal", () => {
            const fields = Object.fromEntries(Array.from({ length: 40 }, (_, index) => [`field${index}`, "value"]));

            const text = formatter.format(logLine({ event: "stock.listed", itemName: "★ 龍".repeat(60), ...fields }));

            expect([Bun.stringWidth(text) <= MAX_COLUMNS, text.endsWith("…")]).toEqual([true, true]);
        });
    });
});
