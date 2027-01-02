import z from "zod";
import type { ShownEntry } from "../../application/watch-activity/watch-activity.response";

export const cents = (description: string) =>
    z
        .number()
        .int()
        .meta({ description: `${description}, in coin cents` });
export const instant = (description: string) =>
    z
        .number()
        .int()
        .meta({ description: `${description}, in epoch milliseconds` });

const accountShape = {
    accountId: z.number().int().meta({ description: "The account it happened to" }),
    at: instant("When it happened"),
};
export const ruleSchema = z
    .object({ type: z.enum(["percentage", "value"]), value: z.union([z.string(), z.number()]) })
    .meta({ description: "The wanted item's rule: a percentage of the recommended price, or a value" });

export const detailsSchema = z
    .object({
        imageUrl: z.string().nullable(),
        type: z.string().nullable(),
        rarity: z.string().nullable(),
        wearName: z.string().nullable(),
        wearFloat: z.number().nullable(),
        stickers: z
            .array(
                z.object({
                    name: z.string(),
                    imageUrl: z.string().nullable(),
                    wear: z.number().nullable().meta({ description: "null when unknown, never clean" }),
                }),
            )
            .nullable(),
        fadePercentage: z.number().nullable(),
        bluePercentage: z.number().nullable(),
    })
    .meta({
        description:
            "How the item looks, as the marketplace, our trade record or the catalog tells; what none of them knows is null, never zero. An item that can't have a wear, like a case, has none",
    });

const itemShape = {
    ...accountShape,
    itemId: z.string().meta({ description: "The id that ties every message of one item together" }),
    itemName: z.string().nullable().meta({ description: "The item's market name, with its Doppler phase" }),
    details: detailsSchema.nullable(),
};

export const sellerSchema = z
    .object({ deliveryRate: z.number().nullable(), deliveryMinutes: z.number().nullable() })
    .meta({ description: "How the seller delivers; null for a new seller" });

export const refusalReasonSchema = z.enum([
    "already_placed",
    "blocked",
    "locked",
    "low_balance",
    "refused",
    "no_answer",
]);

const seenSchema = z
    .object({ ...accountShape, kind: z.literal("seen"), count: z.number().int(), latestName: z.string() })
    .meta({ description: "New items that weren't on the wanted list, grouped at most once a second" });

const connectionSchema = z
    .object({
        ...accountShape,
        kind: z.enum(["online", "offline"]),
        attempt: z.number().int().nullable().meta({ description: "The number of the current try to reconnect" }),
    })
    .meta({ description: "The bot found or lost the marketplace" });

const pauseSchema = z
    .object({ ...accountShape, kind: z.enum(["bidding_paused", "bidding_resumed"]) })
    .meta({ description: "The user paused the bidding, or resumed it; a pause from before the start is told again" });

const decidedSchema = z
    .object({
        ...itemShape,
        kind: z.enum(["approved", "rejected", "skipped"]),
        priceCents: cents("The price it was seen at"),
        recommendedPriceCents: cents("The recommended price").nullable(),
        maxCents: cents("Our maximum"),
        overMaxCents: cents("By how much it passed our maximum, 0 when it didn't"),
        rule: ruleSchema,
        isAuction: z.boolean(),
        endsAt: instant("When the auction ends").nullable(),
        seller: sellerSchema.nullable(),
    })
    .meta({ description: "What the bot decided about an item of the wanted list" });

const bidPlacedSchema = z
    .object({
        ...itemShape,
        kind: z.literal("bid_placed"),
        priceCents: cents("Our bid"),
        isCounterBid: z.boolean(),
        respondedInMs: z
            .number()
            .nullable()
            .meta({ description: "From knowing the other bid until the marketplace answered ours" }),
        endsAt: instant("When the auction ends").nullable(),
    })
    .meta({ description: "The marketplace took our bid" });

const bidRefusedSchema = z
    .object({
        ...itemShape,
        kind: z.literal("bid_refused"),
        priceCents: cents("The bid, which is what the balance had to cover"),
        reason: refusalReasonSchema,
        availableCents: cents("The balance the account had").nullable(),
    })
    .meta({ description: "Our bid didn't count" });

const highestBidSchema = z
    .object({
        ...itemShape,
        kind: z.enum(["leading", "outbid"]),
        highestBidCents: cents("The highest bid"),
        numberOfBids: z.number().int().nullable(),
        maxCents: cents("Our maximum"),
        endsAt: instant("When the auction ends; it can move"),
    })
    .meta({ description: "The highest bid of an auction the bot is in: ours, or another bidder's" });

const auctionEndedSchema = z
    .object({
        ...itemShape,
        kind: z.enum(["won", "lost", "left", "not_joined"]),
        priceCents: cents("The last price known").nullable(),
        maxCents: cents("Our maximum"),
    })
    .meta({ description: "An auction is over for the bot; left means the price passed our maximum" });

const tradeSchema = z
    .object({
        ...itemShape,
        kind: z.enum([
            "bought",
            "awaiting_offer",
            "offer_accepted",
            "received",
            "delivery_failed",
            "purchase_disputed",
            "purchase_cancelled",
            "listed",
            "buyer_found",
            "sale_offer_sent",
            "sale_accepted",
            "sale_offer_cancelled",
            "held",
            "credited",
            "listing_cancelled",
            "sale_disputed",
            "sale_reversed",
        ]),
        priceCents: cents("The price of this step").nullable(),
        profitCents: cents("The profit of a sale, null when unknown").nullable(),
        until: instant("When the trade lock or the hold of the money ends").nullable(),
    })
    .meta({ description: "A step of receiving a bought item or of selling one" });

export const entrySchema = z.union([
    seenSchema,
    connectionSchema,
    pauseSchema,
    decidedSchema,
    bidPlacedSchema,
    bidRefusedSchema,
    highestBidSchema,
    auctionEndedSchema,
    tradeSchema,
]) satisfies z.ZodType<ShownEntry>;

const ENTRY_KINDS = entrySchema.options.flatMap(({ shape: { kind } }): readonly string[] =>
    "options" in kind ? kind.options : [...kind.values],
) as ShownEntry["kind"][];

export const entryKindSchema = z.enum(ENTRY_KINDS as [ShownEntry["kind"], ...ShownEntry["kind"][]]);
