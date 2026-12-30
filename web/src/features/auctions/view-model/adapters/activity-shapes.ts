import { Shape } from "@/shared/lib/shape/shape";
import { STEPS_IN_ORDER } from "../../model/activity/skin-step";
import type { StepName } from "../../model/activity/skin-step";
import { STAGES } from "../../model/activity/stages";

const REASONS = ["already_placed", "blocked", "locked", "low_balance", "refused", "no_answer"];
const NOT_TRADE_STEPS: ReadonlyArray<StepName> = [...STEPS_IN_ORDER.bidding, "won"];
const STEPS: ReadonlyArray<StepName> = STAGES.flatMap((stage) => [...STEPS_IN_ORDER[stage]]);
const TRADE_STEPS = STEPS.filter((step) => !NOT_TRADE_STEPS.includes(step));

const { number, text, flag, nullable, listOf, object, oneOf, anyOf } = Shape;
const orNull = { number: nullable(number), text: nullable(text) };
const itemOrNull = { itemId: text, itemName: orNull.text };
const rule = object({ type: oneOf(["percentage", "value"]), value: anyOf(number, text) });
const seller = nullable(object({ deliveryRate: orNull.number, deliveryMinutes: orNull.number }));
const sticker = object({ name: text, imageUrl: orNull.text, wear: orNull.number });
const refusal = { reason: oneOf(REASONS), priceCents: number, availableCents: orNull.number };
const bid = object({ priceCents: number, by: oneOf(["us", "other"]), at: number });

const details = nullable(
    object({
        imageUrl: orNull.text,
        type: orNull.text,
        rarity: orNull.text,
        wearName: orNull.text,
        wearFloat: orNull.number,
        stickers: nullable(listOf(sticker)),
        fadePercentage: orNull.number,
        bluePercentage: orNull.number,
    }),
);

const connection = object({ kind: oneOf(["online", "offline"]), at: number, attempt: orNull.number });

const pauseChange = object({ kind: oneOf(["bidding_paused", "bidding_resumed"]), at: number });

const decided = object({
    ...itemOrNull,
    at: number,
    priceCents: number,
    recommendedPriceCents: orNull.number,
    maxCents: number,
    overMaxCents: number,
    rule,
    isAuction: flag,
    endsAt: orNull.number,
    details,
    seller,
});

const highestBid = object({
    ...itemOrNull,
    at: number,
    highestBidCents: number,
    numberOfBids: orNull.number,
    maxCents: number,
    endsAt: number,
});

const auctionEnded = object({ ...itemOrNull, at: number, priceCents: orNull.number, maxCents: number });

const tradeStep = object({
    ...itemOrNull,
    at: number,
    priceCents: orNull.number,
    profitCents: orNull.number,
    until: orNull.number,
});

export const ENTRY_SHAPES: Readonly<Record<string, (value: unknown) => boolean>> = {
    seen: object({ at: number, count: number, latestName: text }),
    online: connection,
    offline: connection,
    bidding_paused: pauseChange,
    bidding_resumed: pauseChange,
    approved: decided,
    rejected: decided,
    skipped: decided,
    bid_placed: object({
        ...itemOrNull,
        at: number,
        priceCents: number,
        isCounterBid: flag,
        respondedInMs: orNull.number,
        endsAt: orNull.number,
    }),
    bid_refused: object({ ...itemOrNull, at: number, ...refusal }),
    leading: highestBid,
    outbid: highestBid,
    won: auctionEnded,
    lost: auctionEnded,
    left: auctionEnded,
    not_joined: auctionEnded,
    ...Object.fromEntries(TRADE_STEPS.map((step) => [step, tradeStep])),
};

export const SKIN_SHAPE = object({
    ...itemOrNull,
    stage: oneOf(STAGES),
    step: oneOf(STEPS),
    stepAt: number,
    firstSeenAt: number,
    endsAt: orNull.number,
    openingPriceCents: orNull.number,
    recommendedPriceCents: orNull.number,
    maxCents: orNull.number,
    rule: nullable(rule),
    seller,
    details,
    highestBid: nullable(bid),
    ladder: object({ bids: listOf(bid), total: number, ours: number }),
    respondedInMs: orNull.number,
    refusal: nullable(object(refusal)),
    priceCents: orNull.number,
    until: orNull.number,
});

export const FINISHED_SHAPE = object({
    ...itemOrNull,
    imageUrl: orNull.text,
    result: oneOf(STEPS),
    priceCents: orNull.number,
    profitCents: orNull.number,
    endedAt: number,
});

const anyList = listOf(() => true);

export const STATE_SHAPE = object({
    now: number,
    startedAt: number,
    connection: nullable(object({ isConnected: flag, since: number, attempt: orNull.number })),
    bidding: object({ paused: flag, since: orNull.number }),
    skins: anyList,
    finished: anyList,
    today: object({ won: number, lost: number, left: number, sold: number, lostAndLeftSince: number }),
    quiet: object({ lastMatchAt: orNull.number, checkedItems: number, checkedSince: number }),
    entries: anyList,
});
