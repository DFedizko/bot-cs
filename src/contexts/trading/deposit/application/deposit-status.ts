export const DepositStatus = {
    ERROR: -1,
    PENDING: 0,
    RECEIVED: 1,
    PROCESSING: 2,
    SENDING: 3,
    CONFIRMING: 4,
    SENT: 5,
    COMPLETED: 6,
    DECLINED: 7,
    CANCELED: 8,
    TIMED_OUT: 9,
    CREDITED: 10,
    DISPUTED: 11,
    COMPLETED_BUT_REVERSIBLE: 13,
    TRADE_REVERSED: 14,
    TIMED_OUT_BUT_REVERSIBLE: 15,
} as const;

export type DepositStatus = (typeof DepositStatus)[keyof typeof DepositStatus];

export const ENDED_STATUSES: readonly number[] = [
    DepositStatus.COMPLETED,
    DepositStatus.CREDITED,
    DepositStatus.CANCELED,
    DepositStatus.TIMED_OUT,
    DepositStatus.COMPLETED_BUT_REVERSIBLE,
    DepositStatus.TIMED_OUT_BUT_REVERSIBLE,
];

export const ALERT_STATUSES: readonly number[] = [
    DepositStatus.TIMED_OUT,
    DepositStatus.DISPUTED,
    DepositStatus.TRADE_REVERSED,
    DepositStatus.TIMED_OUT_BUT_REVERSIBLE,
];

export const AWAITING_SEND_STATUSES: readonly number[] = [DepositStatus.SENDING];
