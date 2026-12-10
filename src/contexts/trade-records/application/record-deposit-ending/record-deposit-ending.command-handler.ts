import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import { DepositEnding } from "@/contexts/shared-kernel/events/deposit-ending";
import type { Fact } from "@/packages/building-blocks/fact";
import type { TradeRecord } from "../../domain/trade-record/trade-record";
import { FactKeys } from "../fact-keys";
import type { TradeRecordRepository } from "../trade-record.repository";
import { RecordDepositEndingCommand } from "./record-deposit-ending.command";

type Decision = (record: TradeRecord, fact: Fact) => void;

type Records = TradeRecordRepository.GetByDepositId & TradeRecordRepository.Save;

export class RecordDepositEndingCommandHandler implements CommandHandler<RecordDepositEndingCommand> {
    private static readonly DECISIONS: Readonly<Record<DepositEnding, Decision>> = {
        [DepositEnding.CANCELLED]: (record, fact) => record.cancelListing(fact, DepositEnding.CANCELLED),
        [DepositEnding.TIMED_OUT]: (record, fact) => record.cancelListing(fact, DepositEnding.TIMED_OUT),
        [DepositEnding.DISPUTED]: (record, fact) => record.dispute(fact),
        [DepositEnding.REVERSED]: (record, fact) => record.reverse(fact),
    };

    constructor(private readonly repository: Records) {}

    subscribedTo(): string {
        return RecordDepositEndingCommand.COMMAND_NAME;
    }

    async handle({ depositId, ending, at }: RecordDepositEndingCommand): Promise<void> {
        const fact = FactKeys.ofDeposit(depositId, ending, at);
        const decide = RecordDepositEndingCommandHandler.DECISIONS[ending];
        const record = await this.repository.getByDepositId(depositId);
        decide(record, fact);
        await this.repository.save(record);
    }
}
