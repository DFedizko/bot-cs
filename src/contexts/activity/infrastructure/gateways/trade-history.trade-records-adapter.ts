import type { TradeStep, TradeStepName, TradeStepsReader } from "@/contexts/trade-records";
import type { ActivityFact, TradeKind } from "../../application/activity-entry";
import { purchaseItemId, tradeFact } from "../../application/translate-event/trade-fact";
import type { TradeHistory } from "../../application/watch-activity/trade-history";

type StepKinds = Partial<Readonly<Record<TradeStepName, TradeKind>>>;

export class TradeHistoryTradeRecordsAdapter implements TradeHistory {
    private static readonly LATEST_STEPS = 200;
    private static readonly PURCHASE_KINDS: StepKinds = {
        bought: "bought",
        received: "received",
        cancelled: "purchase_cancelled",
        disputed: "purchase_disputed",
        reversed: "purchase_cancelled",
    };
    private static readonly SALE_KINDS: StepKinds = {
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

    async listLatest(accountId: number): Promise<readonly ActivityFact[]> {
        const steps = await this.steps.listLatest(accountId, TradeHistoryTradeRecordsAdapter.LATEST_STEPS);
        return steps.flatMap((step) => this.mapToFact(step));
    }

    private mapToFact({ step, purchaseId, depositId, marketHashName, ...trade }: TradeStep): ActivityFact[] {
        const { PURCHASE_KINDS, SALE_KINDS } = TradeHistoryTradeRecordsAdapter;
        const kind = purchaseId === null ? SALE_KINDS[step] : PURCHASE_KINDS[step];
        if (kind === undefined) return [];
        const itemId = purchaseId === null ? String(depositId) : purchaseItemId(purchaseId);
        return [tradeFact({ ...trade, kind, itemId, itemName: marketHashName })];
    }
}
