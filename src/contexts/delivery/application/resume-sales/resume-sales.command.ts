import { Command } from "@/packages/building-blocks/command";

export class ResumeSalesCommand extends Command {
    static readonly COMMAND_NAME = "resume_sales";

    constructor(readonly accountId: number) {
        super();
    }
}
