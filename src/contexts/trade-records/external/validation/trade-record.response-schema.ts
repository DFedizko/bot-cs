import z from "zod";
import { TradeRecordOrigin } from "../../domain/trade-record/trade-record-origin";
import { TradeRecordStatus } from "../../domain/trade-record/trade-record-status";
import { TRADE_RECORD_EXAMPLE as EXAMPLE } from "../../infrastructure/docs/trade-record.example";
import { itemDetailsFields } from "./item-details.fields";
import { itemInspectionFields } from "./item-inspection.fields";

const NULL_UNTIL = "null until";

const IN_COIN_CENTS = "in coin cents";

const centsIn = (unit: string) => (description: string, example: number | null) =>
    z
        .number()
        .int()
        .nullable()
        .meta({ description: `${description}, ${unit}`, examples: [example] });

const time = (description: string, example: string | null) =>
    z.iso
        .datetime()
        .nullable()
        .meta({ description, examples: [example] });

export const tradeRecordSchemaIn = (unit: string) => {
    const cents = centsIn(unit);
    return z
        .object({
            id: z.uuid().meta({ description: "The id of the trade record (a UUIDv7)", examples: [EXAMPLE.id] }),
            accountId: z
                .number()
                .int()
                .meta({ description: "The CSGOEmpire account of the trade", examples: [EXAMPLE.accountId] }),
            marketHashName: z
                .string()
                .meta({ description: "The market name of the item", examples: [EXAMPLE.marketHashName] }),
            wearFloat: z
                .number()
                .nullable()
                .meta({
                    description:
                        "The item's float, the best known: the exact one once the bot reads it from Steam, until then the rounded one CSGOEmpire gives; null when unknown or when the item has none, such as a case, a sticker or an agent",
                    examples: [EXAMPLE.wearFloat],
                }),
            ...itemDetailsFields,
            ...itemInspectionFields,
            origin: z.enum(TradeRecordOrigin).meta({
                description:
                    "bot (the bot bought it), manual (found in the CSGOEmpire history) or unknown (first seen when listed)",
                examples: [EXAMPLE.origin],
            }),
            status: z
                .enum(TradeRecordStatus)
                .meta({ description: "Where the trade stands", examples: [EXAMPLE.status] }),
            purchaseId: z
                .number()
                .int()
                .nullable()
                .meta({ description: "CSGOEmpire's id of the purchase", examples: [EXAMPLE.purchaseId] }),
            depositId: z
                .number()
                .int()
                .nullable()
                .meta({ description: "CSGOEmpire's id of the deposit (the sale)", examples: [EXAMPLE.depositId] }),
            assetId: z
                .string()
                .nullable()
                .meta({ description: "Steam's asset id of the listed item", examples: [EXAMPLE.assetId] }),
            purchaseCents: cents("What the item cost, null when unknown", EXAMPLE.purchaseCents),
            purchaseReferenceCents: cents(
                "The reference price (CSGOEmpire's recommended price) when bought, null when unknown",
                EXAMPLE.purchaseReferenceCents,
            ),
            aboveReferenceBps: z
                .number()
                .int()
                .nullable()
                .meta({
                    description:
                        "How far above the reference price (CSGOEmpire's recommended price) the item was bought, as CSGOEmpire reported it, in basis points (100 is 1%, negative is below), null until the bot reads it from the purchase in CSGOEmpire's history, or when CSGOEmpire reported none; trades recorded before this field existed may stay null",
                    examples: [EXAMPLE.aboveReferenceBps],
                }),
            listedCents: cents("The listing price", EXAMPLE.listedCents),
            listedReferenceCents: cents(
                "The reference price (CSGOEmpire's recommended price) when the item got its listing price, null when unknown or not listed yet",
                EXAMPLE.listedReferenceCents,
            ),
            saleCents: cents("The price it sold for", EXAMPLE.saleCents),
            saleReferenceCents: cents(
                "The reference price (CSGOEmpire's recommended price) when sold, null when unknown or not sold yet",
                EXAMPLE.saleReferenceCents,
            ),
            creditedCents: cents("What CSGOEmpire paid", EXAMPLE.creditedCents),
            profitCents: cents(`The profit, ${NULL_UNTIL} credited`, EXAMPLE.profitCents),
            returnBps: z
                .number()
                .int()
                .nullable()
                .meta({
                    description: `The return over the cost, in basis points (10000 is 100%), ${NULL_UNTIL} credited`,
                    examples: [EXAMPLE.returnBps],
                }),
            cycleTimeMs: z
                .number()
                .int()
                .nullable()
                .meta({
                    description: `From the purchase to the credit, in milliseconds, ${NULL_UNTIL} credited`,
                    examples: [EXAMPLE.cycleTimeMs],
                }),
            dailyReturnPpm: z
                .number()
                .int()
                .nullable()
                .optional()
                .meta({
                    description: `The return compounded per day, in parts per million, ${NULL_UNTIL} credited; only with include=dailyReturn`,
                    examples: [EXAMPLE.dailyReturnPpm],
                }),
            annualizedReturnPpm: z
                .number()
                .int()
                .nullable()
                .optional()
                .meta({
                    description: `The daily return compounded over 365 days, in parts per million, ${NULL_UNTIL} credited; only with include=annualizedReturn`,
                    examples: [EXAMPLE.annualizedReturnPpm],
                }),
            boughtAt: time("When it was bought", EXAMPLE.boughtAt),
            receivedAt: time("When Steam delivered it to us", EXAMPLE.receivedAt),
            tradeLockEndsAt: time("When Steam's trade lock ends, null when unknown", EXAMPLE.tradeLockEndsAt),
            listedAt: time("When it was listed on CSGOEmpire", EXAMPLE.listedAt),
            soldAt: time("When a buyer bought it", EXAMPLE.soldAt),
            deliveredAt: time("When the buyer received it", EXAMPLE.deliveredAt),
            reversalWindowEndsAt: time("When the buyer can no longer reverse the trade", EXAMPLE.reversalWindowEndsAt),
            creditedAt: time("When CSGOEmpire paid", EXAMPLE.creditedAt),
            notes: z
                .string()
                .nullable()
                .meta({ description: "The person's notes", examples: [EXAMPLE.notes] }),
        })
        .meta({ examples: [EXAMPLE] });
};

export const tradeRecordSchema = tradeRecordSchemaIn(IN_COIN_CENTS);
