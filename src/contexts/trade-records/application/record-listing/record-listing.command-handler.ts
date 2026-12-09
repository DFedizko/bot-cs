import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import { TradeRecord } from "../../domain/trade-record/trade-record";
import { FactKeys } from "../fact-keys";
import type { TradeRecordRepository } from "../trade-record.repository";
import type { TradeRecordUpdater } from "../trade-record.updater";
import { RecordListingCommand } from "./record-listing.command";

type Lookups = TradeRecordRepository.FindByDepositId &
    TradeRecordRepository.FindByAssetId &
    TradeRecordRepository.FindAwaitingListing;

export class RecordListingCommandHandler implements CommandHandler<RecordListingCommand> {
    private static readonly LISTED = "listed";
    private static readonly DISCOVERED = "discovered";
    private static readonly UNKNOWN_FLOAT = null;

    constructor(
        private readonly repository: Lookups,
        private readonly updater: TradeRecordUpdater,
    ) {}

    subscribedTo(): string {
        return RecordListingCommand.COMMAND_NAME;
    }

    handle(command: RecordListingCommand): Promise<void> {
        const { depositId, assetId, listedCents, at } = command;
        const fact = FactKeys.ofDeposit(depositId, `${RecordListingCommandHandler.LISTED}:${at}`, at);
        return this.updater.update(
            () => this.findOrDiscover(command),
            (record) => record.list(fact, { depositId, assetId, listedCents }),
        );
    }

    private async findOrDiscover(command: RecordListingCommand): Promise<TradeRecord> {
        const known =
            (await this.repository.findByDepositId(command.depositId)) ??
            (await this.repository.findByAssetId(command.assetId)) ??
            (await this.repository.findAwaitingListing(command));
        return known ?? this.discover(command);
    }

    private discover({ accountId, marketHashName, depositId, at }: RecordListingCommand): TradeRecord {
        return TradeRecord.discover(
            { accountId, marketHashName, wearFloat: RecordListingCommandHandler.UNKNOWN_FLOAT },
            FactKeys.ofDeposit(depositId, RecordListingCommandHandler.DISCOVERED, at),
        );
    }
}
