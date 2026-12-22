import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import type { TradeRecord } from "../../domain/trade-record/trade-record";
import { ARRIVING_STATUSES, ENDED_STATUSES } from "../../domain/trade-record/trade-record-status";
import { FactKeys } from "../fact-keys";
import type { PurchaseRecordOpener } from "../record-purchase/purchase-record.opener";
import type { TradeRecordRepository } from "../trade-record.repository";
import { RecordPurchaseCancellationCommand } from "./record-purchase-cancellation.command";

export class RecordPurchaseCancellationCommandHandler implements CommandHandler<RecordPurchaseCancellationCommand> {
    private static readonly CANCELLED = "cancelled";
    private static readonly REVERSED = "reversed";

    constructor(
        private readonly repository: TradeRecordRepository.Save,
        private readonly opener: PurchaseRecordOpener,
    ) {}

    subscribedTo(): string {
        return RecordPurchaseCancellationCommand.COMMAND_NAME;
    }

    async handle({ purchase, cancelledAt }: RecordPurchaseCancellationCommand): Promise<void> {
        const record = await this.opener.findOrOpen(purchase);
        if (ENDED_STATUSES.includes(record.getStatus())) return;
        this.undoPurchase(record, purchase.purchaseId, cancelledAt);
        await this.repository.save(record);
    }

    private undoPurchase(record: TradeRecord, purchaseId: number, at: number): void {
        const { CANCELLED, REVERSED } = RecordPurchaseCancellationCommandHandler;
        if (ARRIVING_STATUSES.includes(record.getStatus()))
            return record.cancel(FactKeys.ofPurchase(purchaseId, CANCELLED, at));
        record.reversePurchase(FactKeys.ofPurchase(purchaseId, REVERSED, at));
    }
}
