import type { PastTradeStep } from "../account-activity/account-activity";

export interface TradeHistory {
    listLatest(accountId: number): Promise<readonly PastTradeStep[]>;
}
