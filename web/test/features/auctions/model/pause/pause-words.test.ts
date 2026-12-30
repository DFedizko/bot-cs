import { describe, expect, it } from "bun:test";
import { describeFinishing } from "@/features/auctions/model/pause/describe-finishing";
import { describePauseStart } from "@/features/auctions/model/pause/describe-pause-start";

const SINCE = new Date(2026, 5, 10, 14, 32).getTime();
const SAME_DAY = new Date(2026, 5, 10, 23, 59).getTime();
const NEXT_DAY = new Date(2026, 5, 11, 0, 1).getTime();

describe("describePauseStart", () => {
    it.each([
        ["the time on the same day", SINCE, SAME_DAY, "Bidding paused since 14:32"],
        ["the day too, once it's another day", SINCE, NEXT_DAY, "Bidding paused since 10 Jun, 14:32"],
        ["no time when the bot doesn't know it", null, SAME_DAY, "Bidding paused"],
    ])("Should say %s", (_words, since, now, expected) => {
        expect(describePauseStart(since, now)).toBe(expected);
    });
});

describe("describeFinishing", () => {
    it.each([
        [0, "No auction is left to finish."],
        [1, "1 auction is still being finished."],
        [3, "3 auctions are still being finished."],
    ])("Should count %d auctions in words", (count, expected) => {
        expect(describeFinishing(count)).toBe(expected);
    });
});
