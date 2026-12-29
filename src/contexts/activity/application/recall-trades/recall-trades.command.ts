import { Command } from "@/packages/building-blocks/command";

export class RecallTradesCommand extends Command {
    static override readonly COMMAND_NAME = "activity_recall_trades";

    constructor(readonly accountId: number) {
        super();
    }
}
