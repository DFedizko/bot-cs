import { Command } from "@/packages/building-blocks/command";

export class ResynchronizeAccountCommand extends Command {
    static readonly COMMAND_NAME = "resynchronize_account";

    constructor(readonly accountId: number) {
        super();
    }
}
