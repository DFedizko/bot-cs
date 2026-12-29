import type { AccountActivity } from "../account-activity/account-activity";
import { ActivityCommandHandler } from "../activity.command-handler";
import type { TradeEntry } from "../watch-activity/activity-entry";
import { RecordPurchaseStepCommand } from "./record-purchase-step.command";

export class RecordPurchaseStepCommandHandler extends ActivityCommandHandler<RecordPurchaseStepCommand> {
    subscribedTo(): string {
        return RecordPurchaseStepCommand.COMMAND_NAME;
    }

    protected record(activity: AccountActivity, command: RecordPurchaseStepCommand): TradeEntry {
        const { accountId, at, step, priceCents, until } = command;
        const trade = { ...activity.identify(command, command.alias), at, priceCents, profitCents: null, until };
        activity.takeTradeStep({ ...trade, step });
        return { kind: step, accountId, ...trade };
    }
}
