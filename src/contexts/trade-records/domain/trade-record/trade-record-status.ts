export enum TradeRecordStatus {
    BOUGHT = "bought",
    RECEIVING = "receiving",
    TRADE_LOCKED = "trade_locked",
    TRADABLE = "tradable",
    LISTED = "listed",
    SOLD = "sold",
    REVERSIBLE = "reversible",
    CREDITED = "credited",
    CANCELLED = "cancelled",
    DISPUTED = "disputed",
    REVERSED = "reversed",
}

export const NEXT_STATUSES: Readonly<Record<TradeRecordStatus, readonly TradeRecordStatus[]>> = {
    [TradeRecordStatus.BOUGHT]: [
        TradeRecordStatus.RECEIVING,
        TradeRecordStatus.TRADE_LOCKED,
        TradeRecordStatus.CANCELLED,
        TradeRecordStatus.DISPUTED,
    ],
    [TradeRecordStatus.RECEIVING]: [
        TradeRecordStatus.TRADE_LOCKED,
        TradeRecordStatus.CANCELLED,
        TradeRecordStatus.DISPUTED,
    ],
    [TradeRecordStatus.TRADE_LOCKED]: [TradeRecordStatus.TRADABLE],
    [TradeRecordStatus.TRADABLE]: [TradeRecordStatus.LISTED],
    [TradeRecordStatus.LISTED]: [TradeRecordStatus.TRADABLE, TradeRecordStatus.SOLD],
    [TradeRecordStatus.SOLD]: [
        TradeRecordStatus.TRADABLE,
        TradeRecordStatus.REVERSIBLE,
        TradeRecordStatus.CREDITED,
        TradeRecordStatus.DISPUTED,
        TradeRecordStatus.REVERSED,
    ],
    [TradeRecordStatus.REVERSIBLE]: [
        TradeRecordStatus.TRADABLE,
        TradeRecordStatus.CREDITED,
        TradeRecordStatus.DISPUTED,
        TradeRecordStatus.REVERSED,
    ],
    [TradeRecordStatus.CREDITED]: [],
    [TradeRecordStatus.CANCELLED]: [],
    [TradeRecordStatus.DISPUTED]: [],
    [TradeRecordStatus.REVERSED]: [],
};

export const ARRIVING_STATUSES: readonly TradeRecordStatus[] = [TradeRecordStatus.BOUGHT, TradeRecordStatus.RECEIVING];

export const HELD_STATUSES: readonly TradeRecordStatus[] = [
    TradeRecordStatus.BOUGHT,
    TradeRecordStatus.RECEIVING,
    TradeRecordStatus.TRADE_LOCKED,
    TradeRecordStatus.TRADABLE,
];

export const UNDELIVERED_SALE_STATUSES: readonly TradeRecordStatus[] = [
    TradeRecordStatus.LISTED,
    TradeRecordStatus.SOLD,
];

export const DELIVERABLE_STATUSES: readonly TradeRecordStatus[] = [
    TradeRecordStatus.SOLD,
    TradeRecordStatus.REVERSIBLE,
    TradeRecordStatus.CREDITED,
    TradeRecordStatus.REVERSED,
    TradeRecordStatus.DISPUTED,
];

export const ENDED_STATUSES: readonly TradeRecordStatus[] = [
    TradeRecordStatus.CREDITED,
    TradeRecordStatus.CANCELLED,
    TradeRecordStatus.DISPUTED,
    TradeRecordStatus.REVERSED,
];
