import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import type { AccountActivities } from "./account-activities";
import type { AccountActivity } from "./account-activity/account-activity";
import type { ActivityLog } from "./activity-log";
import type { ActivityCommand } from "./activity.command";
import type { ActivityEntry } from "./watch-activity/activity-entry";

export abstract class ActivityCommandHandler<TCommand extends ActivityCommand> implements CommandHandler<TCommand> {
    constructor(
        private readonly activities: AccountActivities,
        private readonly log: ActivityLog,
    ) {}

    abstract subscribedTo(): string;

    async handle(command: TCommand): Promise<void> {
        const activity = this.activities.of(command.accountId);
        if (activity.hasTold(command.factKey)) return;
        const entry = this.record(activity, command);
        activity.noteTold(command.factKey);
        this.log.append(entry);
    }

    protected abstract record(activity: AccountActivity, command: TCommand): ActivityEntry;
}
