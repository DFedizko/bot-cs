import { AccountActivity } from "../../application/account-activity/account-activity";
import type { AccountActivities } from "../../application/account-activities";

export class AccountActivitiesInMemory implements AccountActivities {
    private readonly activities = new Map<number, AccountActivity>();

    of(accountId: number): AccountActivity {
        const activity = this.find(accountId) ?? new AccountActivity();
        this.activities.set(accountId, activity);
        return activity;
    }

    find(accountId: number): AccountActivity | undefined {
        return this.activities.get(accountId);
    }
}
