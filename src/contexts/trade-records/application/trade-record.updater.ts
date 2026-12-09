import type { TradeRecord } from "../domain/trade-record/trade-record";
import type { TradeRecordRepository } from "./trade-record.repository";
import { TradeRecordConflictError } from "./trade-record-conflict.error";

export type LoadTradeRecord = () => Promise<TradeRecord>;
export type DecideOn = (record: TradeRecord) => void;

export class TradeRecordUpdater {
    static readonly MAX_ATTEMPTS = 3;
    private static readonly FIRST_ATTEMPT = 1;

    constructor(private readonly repository: TradeRecordRepository.Save) {}

    async update(load: LoadTradeRecord, decide: DecideOn, attempt = TradeRecordUpdater.FIRST_ATTEMPT): Promise<void> {
        const record = await load();
        decide(record);
        try {
            await this.repository.save(record);
        } catch (error: unknown) {
            if (!this.isRetryable(error, attempt)) throw error;
            await this.update(load, decide, attempt + 1);
        }
    }

    private isRetryable(error: unknown, attempt: number): boolean {
        return error instanceof TradeRecordConflictError && attempt < TradeRecordUpdater.MAX_ATTEMPTS;
    }
}
