export const DepositStatus = {
    SENDING: 3,
    COMPLETED: 6,
    CANCELED: 8,
    TIMED_OUT: 9,
    CREDITED: 10,
    DISPUTED: 11,
    TRADE_REVERSED: 14,
} as const;

export const ENDED_STATUSES: readonly number[] = [
    DepositStatus.COMPLETED,
    DepositStatus.CREDITED,
    DepositStatus.CANCELED,
    DepositStatus.TIMED_OUT,
];

export const ALERT_STATUSES: readonly number[] = [
    DepositStatus.TIMED_OUT,
    DepositStatus.DISPUTED,
    DepositStatus.TRADE_REVERSED,
];

export const AWAITING_SEND_STATUSES: readonly number[] = [DepositStatus.SENDING];
