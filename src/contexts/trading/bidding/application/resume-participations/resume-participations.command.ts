import { Command } from "@/packages/building-blocks/command";

export class ResumeParticipationsCommand extends Command {
    static readonly COMMAND_NAME = "resume_participations";

    constructor(readonly accountId: number) {
        super();
    }
}
