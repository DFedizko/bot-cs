import { Command } from "@/packages/building-blocks/command";
import type { ParticipationEnding } from "../../domain/auction-participation/participation-ending";

export class EndParticipationsCommand extends Command {
    static readonly COMMAND_NAME = "end_participations";

    constructor(
        readonly auctionIds: readonly number[],
        readonly ending: ParticipationEnding,
    ) {
        super();
    }
}
