import type { LadderBid, SkinInProgress } from "../activity/skin-in-progress";

export type LadderWho = "opening" | "us" | "other" | "outbid";
export type LadderStep = { priceCents: number; who: LadderWho; label: string; from: number; level: number };

const LOWEST_LEVEL = 16;
const TOP_LEVEL = 92;
const FULL = 100;
const LABELS: Readonly<Record<LadderWho, string>> = { opening: "Opening", us: "Us", other: "Other", outbid: "Outbid" };

const isPassedByUs = (bids: ReadonlyArray<LadderBid>, index: number) =>
    index > 0 && index === bids.length - 2 && bids[index + 1].by === "us" && bids[index - 1].by === "us";

const whoBid = (bids: ReadonlyArray<LadderBid>, index: number): LadderWho => {
    if (bids[index].by === "us") return "us";
    const isAhead = index === bids.length - 1 && bids.some(({ by }) => by === "us");
    return isAhead || isPassedByUs(bids, index) ? "outbid" : "other";
};

export function toLadderSteps(skin: SkinInProgress, limit: number): ReadonlyArray<LadderStep> {
    const { openingPriceCents, ladder, maxCents } = skin;
    const isOpeningKnown = openingPriceCents !== null && ladder.bids.every((bid) => bid.priceCents > openingPriceCents);
    const opening = isOpeningKnown ? [{ priceCents: openingPriceCents, who: "opening" as const }] : [];
    const bids = ladder.bids.map(({ priceCents }, index) => ({ priceCents, who: whoBid(ladder.bids, index) }));
    const steps = [...opening, ...bids].slice(-limit);
    if (steps.length === 0) return [];
    const lowest = steps[0].priceCents;
    const highest = steps[steps.length - 1].priceCents;
    const top = Math.max(maxCents ?? highest, lowest + 1);
    const levelOf = (priceCents: number) =>
        priceCents > top ? FULL : LOWEST_LEVEL + ((priceCents - lowest) / (top - lowest)) * (TOP_LEVEL - LOWEST_LEVEL);
    return steps.map(({ priceCents, who }, index) => ({
        priceCents,
        who,
        label: LABELS[who],
        from: index === 0 ? 0 : levelOf(steps[index - 1].priceCents),
        level: levelOf(priceCents),
    }));
}
