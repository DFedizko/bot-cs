import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import { ENDED_STATUSES } from "../../domain/trade-record/trade-record-status";
import { FactKeys } from "../fact-keys";
import type { TradeRecordRepository } from "../trade-record.repository";
import type { PurchaseRecordOpener } from "./purchase-record.opener";
import { RecordPurchaseCommand } from "./record-purchase.command";

export class RecordPurchaseCommandHandler implements CommandHandler<RecordPurchaseCommand> {
    private static readonly RECEIVING = "receiving";

    constructor(
        private readonly repository: TradeRecordRepository.Save,
        private readonly opener: PurchaseRecordOpener,
    ) {}

    subscribedTo(): string {
        return RecordPurchaseCommand.COMMAND_NAME;
    }

    async handle(command: RecordPurchaseCommand): Promise<void> {
        const receiving = FactKeys.ofPurchase(command.purchaseId, RecordPurchaseCommandHandler.RECEIVING, command.at);
        const record = await this.opener.findOrOpen(command);
        if (ENDED_STATUSES.includes(record.getStatus())) return;
        record.startReceiving(receiving);
        await this.repository.save(record);
    }
}
