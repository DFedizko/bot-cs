import type { ActivityFact } from "../activity-entry";

export interface TradeHistory {
    listLatest(accountId: number): Promise<readonly ActivityFact[]>;
}
