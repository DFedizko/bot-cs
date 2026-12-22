import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import { AuctionId } from "../../domain/auction-participation/auction-id";
import type { AuctionParticipation } from "../../domain/auction-participation/auction-participation";
import type { AuctionParticipationRepository } from "../auction-participation.repository";
import { EndParticipationsCommand } from "./end-participations.command";
import type { ParticipationEnder } from "./participation.ender";

export class EndParticipationsCommandHandler implements CommandHandler<EndParticipationsCommand> {
    constructor(
        private readonly repository: AuctionParticipationRepository,
        private readonly ender: ParticipationEnder,
    ) {}

    subscribedTo(): string {
        return EndParticipationsCommand.COMMAND_NAME;
    }

    async handle({ auctionIds, ending }: EndParticipationsCommand): Promise<void> {
        await this.ender.endAll(await this.findKnown(auctionIds), ending);
    }

    private async findKnown(auctionIds: readonly number[]): Promise<AuctionParticipation[]> {
        const found = await Promise.all(auctionIds.map((id) => this.repository.findByAuctionId(new AuctionId(id))));
        return found.filter((participation) => participation !== undefined);
    }
}
