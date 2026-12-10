import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import { DepositEnding } from "@/contexts/shared-kernel/events/deposit-ending";
import type { Fact } from "@/packages/building-blocks/fact";
import type { TradeRecord } from "../../domain/trade-record/trade-record";
import { FactKeys } from "../fact-keys";
import type { TradeRecordLookup } from "../trade-record.lookup";
import type { TradeRecordUpdater } from "../trade-record.updater";
import { RecordDepositEndingCommand } from "./record-deposit-ending.command";

type Decision = (record: TradeRecord, fact: Fact) => void;

export class RecordDepositEndingCommandHandler implements CommandHandler<RecordDepositEndingCommand> {
    private static readonly DECISIONS: Readonly<Record<DepositEnding, Decision>> = {
        [DepositEnding.CANCELLED]: (record, fact) => record.cancelListing(fact, DepositEnding.CANCELLED),
        [DepositEnding.TIMED_OUT]: (record, fact) => record.cancelListing(fact, DepositEnding.TIMED_OUT),
        [DepositEnding.DISPUTED]: (record, fact) => record.dispute(fact),
        [DepositEnding.REVERSED]: (record, fact) => record.reverse(fact),
    };

    constructor(
        private readonly lookup: TradeRecordLookup,
        private readonly updater: TradeRecordUpdater,
    ) {}

    subscribedTo(): string {
        return RecordDepositEndingCommand.COMMAND_NAME;
    }

    handle({ depositId, ending, at }: RecordDepositEndingCommand): Promise<void> {
        const fact = FactKeys.ofDeposit(depositId, ending, at);
        const decide = RecordDepositEndingCommandHandler.DECISIONS[ending];
        return this.updater.update(
            () => this.lookup.byDepositId(depositId),
            (record) => decide(record, fact),
        );
    }
}
