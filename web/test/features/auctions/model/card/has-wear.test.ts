import { describe, expect, it } from "bun:test";
import { itemDetailsBuilder } from "@/features/auctions/__builders__/item-details.builder";
import { hasWear } from "@/features/auctions/model/card/has-wear";

describe("hasWear", () => {
    it.each([
        ["AWP | Asiimov (Field-Tested)", null, true],
        ["★ Karambit | Doppler (Factory New) - Ruby", null, true],
        ["Sample Case", null, false],
        ["Sample Case", itemDetailsBuilder({ imageUrl: "https://images.test/case.png" }), false],
        ["Sticker | Sample Lion (Holo)", null, false],
        ["Sealed Graffiti | Sample (Brick Red)", null, false],
        ["★ Karambit", itemDetailsBuilder({ wearFloat: 0.1 }), true],
        [null, null, true],
    ])("Should tell whether %s, with %j, has a wear: %p", (itemName, details, expected) => {
        const answer = hasWear(itemName, details);

        expect(answer).toBe(expected);
    });
});
