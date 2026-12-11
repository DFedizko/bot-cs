import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import type { ProjectionRebuilder } from "./projection.rebuilder";
import { RebuildProjectionCommand } from "./rebuild-projection.command";

export class RebuildProjectionCommandHandler implements CommandHandler<RebuildProjectionCommand> {
    constructor(private readonly rebuilder: ProjectionRebuilder) {}

    subscribedTo(): string {
        return RebuildProjectionCommand.COMMAND_NAME;
    }

    handle(): Promise<void> {
        return this.rebuilder.rebuild();
    }
}
