import type { TradeRecord } from "../domain/trade-record/trade-record";
import type { TradeRecordId } from "../domain/trade-record/trade-record-id";

export type ItemOfAccount = { accountId: number; marketHashName: string };

export interface TradeRecordRepository
    extends
        TradeRecordRepository.FindById,
        TradeRecordRepository.FindByPurchaseId,
        TradeRecordRepository.FindByAssetId,
        TradeRecordRepository.FindByDepositId,
        TradeRecordRepository.GetById,
        TradeRecordRepository.GetByPurchaseId,
        TradeRecordRepository.GetByDepositId,
        TradeRecordRepository.FindAwaitingListing,
        TradeRecordRepository.Save {}

export namespace TradeRecordRepository {
    export interface FindById {
        findById(id: TradeRecordId): Promise<TradeRecord | undefined>;
    }

    export interface FindByPurchaseId {
        findByPurchaseId(purchaseId: number): Promise<TradeRecord | undefined>;
    }

    export interface FindByAssetId {
        findByAssetId(assetId: string): Promise<TradeRecord | undefined>;
    }

    export interface FindByDepositId {
        findByDepositId(depositId: number): Promise<TradeRecord | undefined>;
    }

    export interface GetById {
        getById(id: TradeRecordId): Promise<TradeRecord>;
    }

    export interface GetByPurchaseId {
        getByPurchaseId(purchaseId: number): Promise<TradeRecord>;
    }

    export interface GetByDepositId {
        getByDepositId(depositId: number): Promise<TradeRecord>;
    }

    export interface FindAwaitingListing {
        findAwaitingListing(item: ItemOfAccount): Promise<TradeRecord | undefined>;
    }

    export interface Save {
        save(record: TradeRecord): Promise<void>;
    }
}
