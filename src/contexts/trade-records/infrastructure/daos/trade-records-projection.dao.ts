import type { TradeRecordRow } from "./trade-record.row";

export type TradeRecordKey = { purchaseId: number } | { assetId: string } | { depositId: number };

export interface TradeRecordsProjectionDao
    extends
        TradeRecordsProjectionDao.FindStreamId,
        TradeRecordsProjectionDao.FindAwaitingListing,
        TradeRecordsProjectionDao.ReadAll,
        TradeRecordsProjectionDao.ReplaceAll {}

export namespace TradeRecordsProjectionDao {
    export interface FindStreamId {
        findStreamId(key: TradeRecordKey): Promise<string | undefined>;
    }

    export interface FindAwaitingListing {
        findAwaitingListing(accountId: number, marketHashName: string): Promise<string | undefined>;
    }

    export interface ReadAll {
        readAll(): Promise<TradeRecordRow[]>;
    }

    export interface ReplaceAll {
        replaceAll(rows: TradeRecordRow[]): Promise<void>;
    }
}
