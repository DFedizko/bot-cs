import { describe, expect, it } from "bun:test";
import {
    bidPlacedEntry,
    decidedEntry,
    highestBidEntry,
} from "@/features/auctions/__builders__/activity-entries.builder";
import { foldActivity } from "@/features/auctions/__builders__/fold-activity";
import type { ActivityEntry } from "@/features/auctions/model/activity/activity-entry";
import type { ItemDetails } from "@/features/auctions/model/activity/item-details";
import { describeSticker } from "@/features/auctions/model/card/describe-sticker";
import { toFacts } from "@/features/auctions/model/card/to-facts";
import { toFinishedResult } from "@/features/auctions/model/card/to-finished-result";
import { toPattern } from "@/features/auctions/model/card/to-pattern";
import { toPriceOwner } from "@/features/auctions/model/card/to-price-owner";
import { toRoom } from "@/features/auctions/model/card/to-room";
import { toToneOfRarity } from "@/features/auctions/model/card/to-tone-of-rarity";

const matched = decidedEntry("approved");
const skinAfter = (...entries: Array<ActivityEntry>) => foldActivity(entries).skins[0];
const wordsOf = (...entries: Array<ActivityEntry>) =>
    toFacts(skinAfter(...entries)).map(({ figure, note }) => `${figure} ${note}`.trim());

const finished = {
    itemId: "700000001",
    itemName: "AK-47 | Vulcan (Field-Tested)",
    imageUrl: null,
    priceCents: 20_000,
    profitCents: 710,
    endedAt: 0,
};

const patternOf = (percentages: Partial<ItemDetails>) =>
    toPattern({
        imageUrl: null,
        type: null,
        rarity: null,
        wearName: null,
        wearFloat: null,
        stickers: null,
        fadePercentage: null,
        bluePercentage: null,
        ...percentages,
    });

describe("toFacts", () => {
    it("Should tell the recommended price, the bids, our answer and the seller", () => {
        const words = wordsOf(matched, bidPlacedEntry({ respondedInMs: 184 }));

        expect(words).toEqual(["214.50 price is 18.6% below", "1 1 ours", "184 ms", "98.7% in 4 min on average"]);
    });

    it("Should say in words what isn't known", () => {
        const words = wordsOf({ ...matched, recommendedPriceCents: null, seller: null });

        expect(words).toEqual(["Not given", "0 0 ours", "Not yet", "Not given"]);
    });

    it("Should call a price the same when the difference is too small to show", () => {
        const [recommended] = toFacts(
            foldActivity([{ ...matched, priceCents: 122_310, recommendedPriceCents: 122_350 }]).skins[0],
        );

        expect(recommended.note).toBe("same as the price");
    });

    it("Should say when the seller has delivered nothing yet", () => {
        const words = wordsOf({ ...matched, seller: { deliveryRate: null, deliveryMinutes: null } });

        expect(words.at(-1)).toBe("No deliveries yet");
    });
});

describe("toPriceOwner", () => {
    it.each([
        ["opening price", [matched]],
        ["highest bid, ours", [matched, highestBidEntry("leading")]],
        ["highest bid, not ours", [matched, highestBidEntry("outbid")]],
    ])("Should say %s", (expected, entries) => {
        const owner = toPriceOwner(skinAfter(...entries));

        expect(owner).toBe(expected);
    });
});

describe("toRoom", () => {
    it.each([
        [19_240, { amount: "15.67", note: "below our maximum" }],
        [21_000, { amount: "1.93", note: "above our maximum" }],
    ])("Should compare the price %p with our maximum", (highestBidCents, expected) => {
        const room = toRoom(skinAfter(matched, highestBidEntry("outbid", { highestBidCents })));

        expect(room).toEqual(expected);
    });
});

describe("describeSticker", () => {
    it.each([
        [0, "Clean"],
        [0.12, "12% scratched"],
        [0.001, "1% scratched"],
        [null, "Wear not given"],
    ])("Should describe a wear of %p", (wear, expected) => {
        const words = describeSticker({ wear });

        expect(words).toBe(expected);
    });
});

describe("toPattern", () => {
    it.each([
        [{ fadePercentage: 97.42 }, { kind: "fade", label: "Fade", value: "97.4%" }],
        [{ bluePercentage: 43 }, { kind: "blue", label: "Blue", value: "43%" }],
        [{}, null],
    ])("Should show only the pattern a skin has", (percentages, expected) => {
        const pattern = patternOf(percentages);

        expect(pattern).toEqual(expected as typeof pattern);
    });
});

describe("toToneOfRarity", () => {
    it.each([
        ["Covert", "covert"],
        ["Something New", null],
        [null, null],
    ] as const)("Should give %p its colour", (rarity, expected) => {
        const tone = toToneOfRarity(rarity);

        expect(tone).toBe(expected);
    });
});

describe("toFinishedResult", () => {
    it.each([
        [
            { ...finished, result: "won" },
            { amount: "200.00", isProfit: false },
        ],
        [
            { ...finished, result: "credited" },
            { amount: "+7.10", isProfit: true },
        ],
        [
            { ...finished, result: "credited", profitCents: -300 },
            { amount: "−3.00", isProfit: false },
        ],
        [
            { ...finished, result: "credited", profitCents: null },
            { amount: "profit not known", isProfit: false },
        ],
        [
            { ...finished, result: "left", priceCents: null },
            { amount: "no price", isProfit: false },
        ],
    ] as const)("Should tell how a skin ended", (skin, expected) => {
        const result = toFinishedResult(skin);

        expect(result).toMatchObject(expected);
    });
});
