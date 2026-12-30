import type { TradeStep, TradeStepName, TradeStepsReader } from "@/contexts/trade-records";
import type { ItemDetails } from "@/contexts/shared-kernel/events/item-details";
import type { PastTradeStep } from "../../application/account-activity/account-activity";
import { PurchaseAliases } from "../../application/account-activity/purchase-aliases";
import type { TradeStepName as ActivityStepName } from "../../application/account-activity/skin-step";
import type { TradeHistory } from "../../application/recall-trades/trade-history";

type StepNames = Partial<Readonly<Record<TradeStepName, ActivityStepName>>>;
type RecordedDetails = Pick<TradeStep, "wearFloat" | "fadePercentage" | "bluePercentage" | "stickers">;

export class TradeHistoryTradeRecordsAdapter implements TradeHistory {
    private static readonly LATEST_STEPS = 200;
    private static readonly PURCHASE_STEPS: StepNames = {
        bought: "bought",
        received: "received",
        cancelled: "purchase_cancelled",
        disputed: "purchase_disputed",
        reversed: "purchase_cancelled",
    };
    private static readonly SALE_STEPS: StepNames = {
        listed: "listed",
        sold: "buyer_found",
        delivered: "sale_accepted",
        held: "held",
        credited: "credited",
        listing_cancelled: "listing_cancelled",
        disputed: "sale_disputed",
        reversed: "sale_reversed",
    };

    constructor(private readonly steps: TradeStepsReader) {}

    async listLatest(accountId: number): Promise<readonly PastTradeStep[]> {
        const steps = await this.steps.listLatest(accountId, TradeHistoryTradeRecordsAdapter.LATEST_STEPS);
        return steps.flatMap((step) => this.mapToPastStep(step));
    }

    private mapToPastStep({
        key: factKey,
        step: recorded,
        purchaseId,
        depositId,
        ...trade
    }: TradeStep): PastTradeStep[] {
        const { PURCHASE_STEPS, SALE_STEPS } = TradeHistoryTradeRecordsAdapter;
        const step = purchaseId === null ? SALE_STEPS[recorded] : PURCHASE_STEPS[recorded];
        if (step === undefined) return [];
        const itemId = purchaseId === null ? String(depositId) : PurchaseAliases.idOf(purchaseId);
        const { at, marketHashName: itemName, priceCents, profitCents, until } = trade;
        return [
            { factKey, step, itemId, itemName, at, priceCents, profitCents, until, details: this.detailsOf(trade) },
        ];
    }

    private detailsOf({ wearFloat, fadePercentage, bluePercentage, stickers }: RecordedDetails): ItemDetails {
        return {
            imageUrl: null,
            type: null,
            rarity: null,
            wearName: null,
            wearFloat,
            stickers: stickers?.map(({ name, wear }) => ({ name, imageUrl: null, wear })) ?? null,
            fadePercentage,
            bluePercentage,
        };
    }
}
