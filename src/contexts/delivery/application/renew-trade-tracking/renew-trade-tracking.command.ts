import { Command } from "@/packages/building-blocks/command";

export class RenewTradeTrackingCommand extends Command {
    static readonly COMMAND_NAME = "renew_trade_tracking";

    constructor(readonly accountId: number) {
        super();
    }
}
