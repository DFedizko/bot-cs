import type { AccountActivity } from "../account-activity/account-activity";
import { ActivityCommandHandler } from "../activity.command-handler";
import type { PauseEntry } from "../watch-activity/activity-entry";
import { ChangePauseCommand } from "./change-pause.command";

export class ChangePauseCommandHandler extends ActivityCommandHandler<ChangePauseCommand> {
    subscribedTo(): string {
        return ChangePauseCommand.COMMAND_NAME;
    }

    protected record(activity: AccountActivity, { accountId, at, paused, since }: ChangePauseCommand): PauseEntry {
        activity.changePause({ paused, since });
        return { kind: paused ? "bidding_paused" : "bidding_resumed", accountId, at };
    }
}
