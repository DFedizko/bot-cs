import type { TradeRecordStatus } from "../../domain/trade-record/trade-record-status";
import type { DatedTradeLock } from "../trade-locks.dao";

export type ActiveSale = {
    depositId: number;
    status: TradeRecordStatus;
    assetId: string;
    marketHashName: string;
    priceCents: number;
    listedReferenceCents: number | null;
    listedAt: number;
};

export type ActiveTrades = { lockEnds: DatedTradeLock[]; sales: ActiveSale[] };

export interface ActiveTradesGateway {
    read(): Promise<ActiveTrades>;
}
