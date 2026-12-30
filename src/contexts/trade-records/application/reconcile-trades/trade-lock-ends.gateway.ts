import type { DatedTradeLock } from "../trade-locks.dao";

export interface TradeLockEndsGateway {
    readLockEnds(): Promise<DatedTradeLock[]>;
}
