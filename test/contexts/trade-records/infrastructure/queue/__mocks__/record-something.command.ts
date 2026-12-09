import { Command } from "@/packages/building-blocks/command";

export class RecordSomethingCommand extends Command {
    static readonly COMMAND_NAME = "record_something";

    constructor(readonly depositId: number) {
        super();
    }
}

export const queuedFact = () => ({ eventName: "item_sold", command: new RecordSomethingCommand(370209840) });
