import type { Clock } from "@/packages/application/clock";
import type { ItemOfAccount, TradeRecordRepository } from "../../application/trade-record.repository";
import { TradeRecordNotFoundError } from "../../application/trade-record-not-found.error";
import { TradeRecord } from "../../domain/trade-record/trade-record";
import { TradeRecordId } from "../../domain/trade-record/trade-record-id";
import type { TradeRecordEventsDao } from "../daos/trade-record-events.dao";
import type { TradeRecordKey, TradeRecordsProjectionDao } from "../daos/trade-records-projection.dao";
import type { TradeRecordEventMapper } from "../persistence/trade-record-event.mapper";
import { TradeRecordProjectionMapper } from "../persistence/trade-record-projection.mapper";

type ProjectionLookups = TradeRecordsProjectionDao.FindStreamId & TradeRecordsProjectionDao.FindAwaitingListing;
type EventStore = TradeRecordEventsDao.Append & TradeRecordEventsDao.ReadStream;

export class TradeRecordRepositoryDaoImpl implements TradeRecordRepository {
    private static readonly NEXT_VERSION = 1;

    constructor(
        private readonly events: EventStore,
        private readonly projection: ProjectionLookups,
        private readonly mapper: TradeRecordEventMapper,
        private readonly clock: Clock,
    ) {}

    async findById(id: TradeRecordId): Promise<TradeRecord | undefined> {
        const rows = await this.events.readStream(id.getValue());
        if (rows.length === 0) return undefined;
        return TradeRecord.fromHistory(
            id,
            rows.map((row) => this.mapper.toEvent(row)),
        );
    }

    findByPurchaseId(purchaseId: number): Promise<TradeRecord | undefined> {
        return this.findByKey({ purchaseId });
    }

    findByAssetId(assetId: string): Promise<TradeRecord | undefined> {
        return this.findByKey({ assetId });
    }

    findByDepositId(depositId: number): Promise<TradeRecord | undefined> {
        return this.findByKey({ depositId });
    }

    async getById(id: TradeRecordId): Promise<TradeRecord> {
        return this.require(await this.findById(id), `id ${id.getValue()}`);
    }

    async getByPurchaseId(purchaseId: number): Promise<TradeRecord> {
        return this.require(await this.findByPurchaseId(purchaseId), `purchase id ${purchaseId}`);
    }

    async getByDepositId(depositId: number): Promise<TradeRecord> {
        return this.require(await this.findByDepositId(depositId), `deposit id ${depositId}`);
    }

    async findAwaitingListing({ accountId, marketHashName }: ItemOfAccount): Promise<TradeRecord | undefined> {
        return this.findByStreamId(await this.projection.findAwaitingListing(accountId, marketHashName));
    }

    async save(record: TradeRecord): Promise<void> {
        const expectedVersion = record.getVersion();
        const events = record.pullDomainEvents();
        if (events.length === 0) return;
        const recordedAt = this.clock.now();
        await this.events.append({
            streamId: record.getId().getValue(),
            expectedVersion,
            events: events.map((event, index) =>
                this.mapper.toRow(
                    event,
                    expectedVersion + index + TradeRecordRepositoryDaoImpl.NEXT_VERSION,
                    recordedAt,
                ),
            ),
            projection: TradeRecordProjectionMapper.toRow(record.toPrimitives(), recordedAt),
        });
    }

    private require(record: TradeRecord | undefined, key: string): TradeRecord {
        if (!record) throw new TradeRecordNotFoundError(key);
        return record;
    }

    private async findByKey(key: TradeRecordKey): Promise<TradeRecord | undefined> {
        return this.findByStreamId(await this.projection.findStreamId(key));
    }

    private findByStreamId(streamId: string | undefined): Promise<TradeRecord | undefined> {
        return streamId === undefined ? Promise.resolve(undefined) : this.findById(TradeRecordId.restore(streamId));
    }
}
