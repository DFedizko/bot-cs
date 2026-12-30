import { and, desc, eq, inArray, notLike } from "drizzle-orm";
import type { DrizzleDatabase } from "@/packages/external/database/drizzle-database";
import type { TradeStep, TradeStepName, TradeStepsReader } from "../../application/list-trade-steps/trade-steps.reader";
import { TradeRecordCancelledEvent } from "../../domain/trade-record/events/trade-record-cancelled.event";
import { TradeRecordCreditedEvent } from "../../domain/trade-record/events/trade-record-credited.event";
import { TradeRecordDeliveredEvent } from "../../domain/trade-record/events/trade-record-delivered.event";
import { TradeRecordDisputedEvent } from "../../domain/trade-record/events/trade-record-disputed.event";
import { TradeRecordListedEvent } from "../../domain/trade-record/events/trade-record-listed.event";
import { TradeRecordListingCancelledEvent } from "../../domain/trade-record/events/trade-record-listing-cancelled.event";
import { TradeRecordOpenedEvent } from "../../domain/trade-record/events/trade-record-opened.event";
import { TradeRecordReceivedEvent } from "../../domain/trade-record/events/trade-record-received.event";
import { TradeRecordRelistedEvent } from "../../domain/trade-record/events/trade-record-relisted.event";
import { TradeRecordReversalWindowStartedEvent } from "../../domain/trade-record/events/trade-record-reversal-window-started.event";
import { TradeRecordReversedEvent } from "../../domain/trade-record/events/trade-record-reversed.event";
import { TradeRecordSoldEvent } from "../../domain/trade-record/events/trade-record-sold.event";
import { tradeRecordEvents as events } from "../persistence/trade-record-events.schema";
import { tradeRecords as records } from "../persistence/trade-records.schema";

type StepPayload = Partial<
    Record<"purchaseCents" | "listedCents" | "saleCents" | "creditedCents" | "tradeLockEndsAt" | "endsAt", number>
>;
type StepRow = Omit<TradeStep, "step" | "purchaseId" | "depositId" | "priceCents" | "until"> & {
    eventType: string;
    payload: string;
};

export class TradeStepsReaderDrizzle implements TradeStepsReader {
    private static readonly STEPS: Readonly<Record<string, TradeStepName>> = {
        [TradeRecordOpenedEvent.EVENT_NAME]: "bought",
        [TradeRecordReceivedEvent.EVENT_NAME]: "received",
        [TradeRecordListedEvent.EVENT_NAME]: "listed",
        [TradeRecordRelistedEvent.EVENT_NAME]: "listed",
        [TradeRecordSoldEvent.EVENT_NAME]: "sold",
        [TradeRecordDeliveredEvent.EVENT_NAME]: "delivered",
        [TradeRecordReversalWindowStartedEvent.EVENT_NAME]: "held",
        [TradeRecordCreditedEvent.EVENT_NAME]: "credited",
        [TradeRecordListingCancelledEvent.EVENT_NAME]: "listing_cancelled",
        [TradeRecordCancelledEvent.EVENT_NAME]: "cancelled",
        [TradeRecordDisputedEvent.EVENT_NAME]: "disputed",
        [TradeRecordReversedEvent.EVENT_NAME]: "reversed",
    };
    private static readonly DISCOVERED = "deposit:%:discovered";
    private static readonly KEY = /^(purchase|deposit):(\d+):/;
    private static readonly PURCHASE = "purchase";

    constructor(private readonly database: DrizzleDatabase) {}

    async listLatest(accountId: number, limit: number): Promise<TradeStep[]> {
        const rows = this.database
            .select({
                key: events.factKey,
                at: events.occurredAt,
                eventType: events.eventType,
                payload: events.payload,
                accountId: records.accountId,
                marketHashName: records.marketHashName,
                profitCents: records.profitCents,
                wearFloat: records.wearFloat,
                fadePercentage: records.fadePercentage,
                bluePercentage: records.bluePercentage,
                stickers: records.stickers,
            })
            .from(events)
            .innerJoin(records, eq(records.tradeRecordId, events.streamId))
            .where(
                and(
                    eq(records.accountId, accountId),
                    inArray(events.eventType, Object.keys(TradeStepsReaderDrizzle.STEPS)),
                    notLike(events.factKey, TradeStepsReaderDrizzle.DISCOVERED),
                ),
            )
            .orderBy(desc(events.occurredAt), desc(events.globalPosition))
            .limit(limit)
            .all();
        return rows.toReversed().flatMap((row) => this.mapToStep(row));
    }

    private mapToStep({ eventType, payload, profitCents, ...row }: StepRow): TradeStep[] {
        const step = TradeStepsReaderDrizzle.STEPS[eventType];
        const [, side, id] = TradeStepsReaderDrizzle.KEY.exec(row.key) ?? [];
        if (step === undefined || id === undefined) return [];
        const isPurchase = side === TradeStepsReaderDrizzle.PURCHASE;
        const told = JSON.parse(payload) as StepPayload;
        return [
            {
                ...row,
                step,
                purchaseId: isPurchase ? Number(id) : null,
                depositId: isPurchase ? null : Number(id),
                priceCents: told.creditedCents ?? told.saleCents ?? told.listedCents ?? told.purchaseCents ?? null,
                profitCents: step === "credited" ? profitCents : null,
                until: told.tradeLockEndsAt ?? told.endsAt ?? null,
            },
        ];
    }
}
