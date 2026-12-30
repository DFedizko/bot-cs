import { Command } from "@/packages/building-blocks/command";

export class AnnouncePauseCommand extends Command {
    static readonly COMMAND_NAME = "announce_pause";

    constructor(public readonly accountId: number) {
        super();
    }
}
