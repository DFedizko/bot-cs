import { describe, expect, it } from "bun:test";
import {
    bidPlacedEntry,
    decidedEntry,
    highestBidEntry,
} from "@/features/auctions/__builders__/activity-entries.builder";
import { MINUTE, SECOND } from "@/features/auctions/__builders__/auction-times";
import { foldActivity } from "@/features/auctions/__builders__/fold-activity";
import { describeRule } from "@/features/auctions/model/card/describe-rule";
import { formatAgo } from "@/features/auctions/model/card/format-ago";
import { formatDuration } from "@/features/auctions/model/card/format-duration";
import { toLadderSteps } from "@/features/auctions/model/card/to-ladder-steps";

const HOUR = 60 * MINUTE;
const LIMIT = 6;

describe("formatDuration", () => {
    it.each([
        [41 * SECOND, "0:41"],
        [87 * SECOND, "1:27"],
        [200, "0:01"],
        [0, "0:00"],
        [-5 * SECOND, "0:00"],
        [5 * HOUR + 4 * MINUTE, "5h 04m"],
        [54 * HOUR, "2d 6h"],
    ])("Should write %p ms as %s", (ms, expected) => {
        const text = formatDuration(ms);

        expect(text).toBe(expected);
    });
});

describe("formatAgo", () => {
    it.each([
        [SECOND, "now"],
        [11 * SECOND, "11 s"],
        [12 * MINUTE, "12 min"],
        [3 * HOUR, "3 h"],
        [49 * HOUR, "2 d"],
    ])("Should write %p ms as %s", (ms, expected) => {
        const text = formatAgo(ms);

        expect(text).toBe(expected);
    });
});

describe("describeRule", () => {
    it.each([
        [{ type: "percentage", value: "-3" }, "On the wanted list, up to 3% below the recommended price"],
        [{ type: "percentage", value: 4.5 }, "On the wanted list, up to 4.5% above the recommended price"],
        [{ type: "percentage", value: "0" }, "On the wanted list, up to the recommended price"],
        [{ type: "value", value: 20_807 }, "On the wanted list, up to 208.07"],
        [null, "Not known"],
    ] as const)("Should tell the wanted item's own rule", (rule, expected) => {
        const reason = describeRule(rule);

        expect(reason).toBe(expected);
    });
});

describe("toLadderSteps", () => {
    const [skin] = foldActivity([
        decidedEntry("approved"),
        bidPlacedEntry(),
        highestBidEntry("outbid"),
        bidPlacedEntry({ priceCents: 18_270 }),
    ]).skins;

    it("Should climb from the opening price, marking the bid we answered", () => {
        const steps = toLadderSteps(skin, LIMIT);

        expect(steps.map(({ label, priceCents }) => [label, priceCents])).toEqual([
            ["Opening", 17_100],
            ["Us", 17_460],
            ["Outbid", 17_910],
            ["Us", 18_270],
        ]);
        expect(steps.every(({ from, level }) => from < level)).toBe(true);
    });

    it("Should keep only the latest steps", () => {
        const steps = toLadderSteps(skin, 2);

        expect(steps.map(({ label }) => label)).toEqual(["Outbid", "Us"]);
    });
});
