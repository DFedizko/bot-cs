import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import { TradeRecord } from "../../domain/trade-record/trade-record";
import { FactKeys } from "../fact-keys";
import type { TradeRecordRepository } from "../trade-record.repository";
import type { TradeLockEndAnnouncer } from "../end-trade-lock/trade-lock-end.announcer";
import { RecordListingCommand } from "./record-listing.command";

type Records = TradeRecordRepository.FindByDepositId &
    TradeRecordRepository.FindByAssetId &
    TradeRecordRepository.FindAwaitingListing &
    TradeRecordRepository.Save;

export class RecordListingCommandHandler implements CommandHandler<RecordListingCommand> {
    private static readonly LISTED = "listed";
    private static readonly DISCOVERED = "discovered";
    private static readonly UNKNOWN_FLOAT = null;

    constructor(
        private readonly repository: Records,
        private readonly lockEnds: TradeLockEndAnnouncer,
    ) {}

    subscribedTo(): string {
        return RecordListingCommand.COMMAND_NAME;
    }

    async handle(command: RecordListingCommand): Promise<void> {
        const { depositId, assetId, listedCents, listedReferenceCents, at } = command;
        const fact = FactKeys.ofDeposit(depositId, `${RecordListingCommandHandler.LISTED}:${at}`, at);
        const record = await this.findOrDiscover(command);
        const status = record.getStatus();
        record.list(fact, { depositId, assetId, listedCents, listedReferenceCents });
        await this.repository.save(record);
        await this.lockEnds.announce(status, record);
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
