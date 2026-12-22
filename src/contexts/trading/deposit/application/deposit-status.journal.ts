import type { DepositStatusChange } from "./track-deposit-update/deposit-status-change";

export const DepositStatusSource = { LIVE: "live", RECONCILER: "reconciler" } as const;

export type DepositStatusSource = (typeof DepositStatusSource)[keyof typeof DepositStatusSource];

export interface DepositStatusJournal {
    observe(change: DepositStatusChange, source: DepositStatusSource): void;
}
