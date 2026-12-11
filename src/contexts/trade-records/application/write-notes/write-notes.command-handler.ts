import type { Clock } from "@/packages/application/clock";
import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import { TradeRecordId } from "../../domain/trade-record/trade-record-id";
import { FactKeys } from "../fact-keys";
import type { TradeRecordRepository } from "../trade-record.repository";
import { WriteNotesCommand } from "./write-notes.command";

type Records = TradeRecordRepository.GetById & TradeRecordRepository.Save;

export class WriteNotesCommandHandler implements CommandHandler<WriteNotesCommand> {
    private static readonly STEP = "notes";

    constructor(
        private readonly repository: Records,
        private readonly clock: Clock,
    ) {}

    subscribedTo(): string {
        return WriteNotesCommand.COMMAND_NAME;
    }

    async handle({ tradeRecordId, notes }: WriteNotesCommand): Promise<void> {
        const at = this.clock.now();
        const record = await this.repository.getById(TradeRecordId.restore(tradeRecordId));
        record.writeNotes(FactKeys.ofRecord(tradeRecordId, WriteNotesCommandHandler.STEP, at), notes);
        await this.repository.save(record);
    }
}
