import type { AccountActivity } from "./account-activity/account-activity";

export interface AccountActivities {
    of(accountId: number): AccountActivity;
}
