import type { Clock } from "@/packages/application/clock";
import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import { ParticipationEnding } from "../../domain/auction-participation/participation-ending";
import type { AuctionParticipationRepository } from "../auction-participation.repository";
import type { ParticipationEnder } from "./participation.ender";
import { SweepParticipationsCommand } from "./sweep-participations.command";

export class SweepParticipationsCommandHandler implements CommandHandler<SweepParticipationsCommand> {
    static readonly GRACE_MS = 5 * 60_000;

    constructor(
        private readonly repository: AuctionParticipationRepository,
        private readonly ender: ParticipationEnder,
        private readonly clock: Clock,
    ) {}

    subscribedTo(): string {
        return SweepParticipationsCommand.COMMAND_NAME;
    }

    async handle(): Promise<void> {
        const now = this.clock.now();
        const participations = await this.repository.findAll();
        const stale = participations.filter((participation) =>
            participation.isOverAt(now, SweepParticipationsCommandHandler.GRACE_MS),
        );
        await this.ender.endAll(stale, ParticipationEnding.EXPIRED);
    }
}
