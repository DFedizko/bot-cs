import type { AccountActivity } from "../account-activity/account-activity";
import { ActivityCommandHandler } from "../activity.command-handler";
import type { ConnectionEntry } from "../watch-activity/activity-entry";
import { ChangeConnectionCommand } from "./change-connection.command";

export class ChangeConnectionCommandHandler extends ActivityCommandHandler<ChangeConnectionCommand> {
    subscribedTo(): string {
        return ChangeConnectionCommand.COMMAND_NAME;
    }

    protected record(activity: AccountActivity, command: ChangeConnectionCommand): ConnectionEntry {
        const { accountId, at, isConnected, attempt } = command;
        activity.changeConnection(isConnected, attempt, at);
        return { kind: isConnected ? "online" : "offline", accountId, at, attempt };
    }
}
