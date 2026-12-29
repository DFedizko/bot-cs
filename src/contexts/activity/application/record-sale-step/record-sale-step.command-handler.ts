import type { AccountActivity } from "../account-activity/account-activity";
import { ActivityCommandHandler } from "../activity.command-handler";
import type { TradeEntry } from "../watch-activity/activity-entry";
import { RecordSaleStepCommand } from "./record-sale-step.command";

export class RecordSaleStepCommandHandler extends ActivityCommandHandler<RecordSaleStepCommand> {
    subscribedTo(): string {
        return RecordSaleStepCommand.COMMAND_NAME;
    }

    protected record(activity: AccountActivity, command: RecordSaleStepCommand): TradeEntry {
        const { accountId, at, step, priceCents, until } = command;
        const trade = { ...activity.identify(command), at, priceCents, profitCents: null, until };
        activity.takeTradeStep({ ...trade, step });
        return { kind: step, accountId, ...trade };
    }
}
