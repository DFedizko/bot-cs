import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import { ENDED_STATUSES } from "../../domain/trade-record/trade-record-status";
import { FactKeys } from "../fact-keys";
import type { TradeRecordRepository } from "../trade-record.repository";
import type { PurchaseRecordOpener } from "./purchase-record.opener";
import { RecordPurchaseCommand } from "./record-purchase.command";

export class RecordPurchaseCommandHandler implements CommandHandler<RecordPurchaseCommand> {
    private static readonly DESCRIBED = "described";
    private static readonly RECEIVING = "receiving";

    constructor(
        private readonly repository: TradeRecordRepository.Save,
        private readonly opener: PurchaseRecordOpener,
    ) {}

    subscribedTo(): string {
        return RecordPurchaseCommand.COMMAND_NAME;
    }

    async handle(command: RecordPurchaseCommand): Promise<void> {
        const { DESCRIBED, RECEIVING } = RecordPurchaseCommandHandler;
        const record = await this.opener.findOrOpen(command);
        record.describeItem(FactKeys.ofPurchase(command.purchaseId, DESCRIBED, command.at), command.itemDetails);
        if (!ENDED_STATUSES.includes(record.getStatus()))
            record.startReceiving(FactKeys.ofPurchase(command.purchaseId, RECEIVING, command.at));
        await this.repository.save(record);
    }
}
