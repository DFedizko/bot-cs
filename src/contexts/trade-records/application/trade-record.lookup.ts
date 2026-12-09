import type { TradeRecord } from "../domain/trade-record/trade-record";
import type { TradeRecordRepository } from "./trade-record.repository";
import { TradeRecordNotFoundError } from "./trade-record-not-found.error";

type Lookups = TradeRecordRepository.FindByPurchaseId & TradeRecordRepository.FindByDepositId;

export class TradeRecordLookup {
    constructor(private readonly repository: Lookups) {}

    async byPurchaseId(purchaseId: number): Promise<TradeRecord> {
        return this.require(await this.repository.findByPurchaseId(purchaseId), `purchase id ${purchaseId}`);
    }

    async byDepositId(depositId: number): Promise<TradeRecord> {
        return this.require(await this.repository.findByDepositId(depositId), `deposit id ${depositId}`);
    }

    private require(record: TradeRecord | undefined, key: string): TradeRecord {
        if (!record) throw new TradeRecordNotFoundError(key);
        return record;
    }
}
