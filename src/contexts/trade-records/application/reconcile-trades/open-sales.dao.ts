import type { TradeRecordStatus } from "../../domain/trade-record/trade-record-status";

export type OpenSale = { depositId: number; status: TradeRecordStatus };

export interface OpenSalesDao {
    findOpen(accountId: number): Promise<OpenSale[]>;
}
