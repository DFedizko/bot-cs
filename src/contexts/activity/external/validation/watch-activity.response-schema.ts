import z from "zod";
import type {
    PresentState,
    ShownFinishedSkin,
    ShownSkin,
} from "../../application/watch-activity/watch-activity.response";
import type { ActivityMessage } from "../../infrastructure/controllers/activity-messages";
import { BID_PLACED_EXAMPLE } from "../../infrastructure/docs/watch-activity.example";
import {
    cents,
    detailsSchema,
    entryKindSchema,
    entrySchema,
    instant,
    refusalReasonSchema,
    ruleSchema,
    sellerSchema,
} from "./activity-entry.schemas";

const count = (description: string) => z.number().int().meta({ description });
const messageId = z.string().meta({ description: "The message's position, sent back as Last-Event-ID" });

const bidSchema = z
    .object({ priceCents: cents("The bid"), by: z.enum(["us", "other"]), at: instant("When it was made") })
    .meta({ description: "A bid, ours or another bidder's" });

const skinSchema = z.object({
    itemId: z.string(),
    itemName: z.string().nullable(),
    stage: z.enum(["bidding", "receiving", "selling"]),
    step: entryKindSchema,
    stepAt: instant("When the last step happened"),
    firstSeenAt: instant("When the bot first saw it"),
    endsAt: instant("When the auction ends").nullable(),
    openingPriceCents: cents("The price when the bot first saw it").nullable(),
    recommendedPriceCents: cents("The recommended price").nullable(),
    maxCents: cents("Our maximum").nullable(),
    rule: ruleSchema.nullable(),
    seller: sellerSchema.nullable(),
    details: detailsSchema.nullable(),
    highestBid: bidSchema.nullable(),
    ladder: z
        .object({ bids: z.array(bidSchema), total: count("Every bid made"), ours: count("How many were ours") })
        .meta({ description: "The latest bids, lowest first" }),
    respondedInMs: z.number().nullable().meta({ description: "How fast we last answered; null before the first" }),
    refusal: z
        .object({
            reason: refusalReasonSchema,
            priceCents: cents("The refused bid"),
            availableCents: cents("The balance the account had").nullable(),
        })
        .nullable(),
    priceCents: cents("The price we paid or sell for").nullable(),
    until: instant("When the trade lock or the hold of the money ends").nullable(),
}) satisfies z.ZodType<ShownSkin>;

const finishedSchema = z.object({
    itemId: z.string(),
    itemName: z.string().nullable(),
    details: detailsSchema.nullable(),
    result: entryKindSchema,
    priceCents: cents("The last price").nullable(),
    profitCents: cents("The profit of a sale, null when unknown").nullable(),
    endedAt: instant("When it ended"),
}) satisfies z.ZodType<ShownFinishedSkin>;

const stateSchema = z.object({
    now: instant("The bot's time"),
    startedAt: instant("When the bot started"),
    connection: z
        .object({ isConnected: z.boolean(), since: instant("Since when"), attempt: z.number().int().nullable() })
        .nullable()
        .meta({ description: "The bot's connection to the marketplace, null until it is first known" }),
    bidding: z
        .object({
            paused: z.boolean(),
            since: instant("When the pause began, null when it isn't paused or isn't known").nullable(),
        })
        .meta({ description: "Whether the account's bidding is paused; what already started goes on" }),
    skins: z.array(skinSchema).meta({ description: "The skins in progress, oldest first" }),
    finished: z.array(finishedSchema).meta({ description: "The latest finished skins, newest first" }),
    today: z.object({
        won: count("Items won or bought today"),
        lost: count("Auctions lost today"),
        left: count("Auctions left today because the price passed our maximum"),
        sold: count("Sales credited today"),
        lostAndLeftSince: instant("Lost and left are only counted since the bot started, which was"),
    }),
    quiet: z.object({
        lastMatchAt: instant("When an item last matched the wanted list").nullable(),
        checkedItems: count("How many items were checked since checkedSince"),
        checkedSince: instant("One hour ago, or when the bot started if later; while paused, when the pause began"),
    }),
    entries: z
        .array(z.intersection(entrySchema, z.object({ id: messageId })))
        .meta({ description: "The latest entries, oldest first" }),
}) satisfies z.ZodType<PresentState>;

export const activityMessageSchema = z
    .union([
        z
            .object({ id: messageId, name: z.literal("state"), data: stateSchema })
            .meta({ description: "The present state: the first message of a new stream" }),
        z
            .object({ id: messageId, name: entryKindSchema, data: entrySchema })
            .meta({ description: "Something that just happened, named by its kind" }),
        z
            .object({ name: z.literal("heartbeat"), data: z.object({ now: instant("The bot's time") }) })
            .meta({ description: "The stream is alive; sent every few seconds" }),
    ])
    .meta({ examples: [BID_PLACED_EXAMPLE] }) satisfies z.ZodType<
    ActivityMessage | { name: "heartbeat"; data: { now: number } }
>;
