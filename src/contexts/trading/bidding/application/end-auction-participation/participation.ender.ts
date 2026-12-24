import type { EventBus } from "@/packages/application/event-bus";
import type { Logger } from "@/packages/application/logger";
import { AuctionId } from "../../domain/auction-participation/auction-id";
import type { AuctionParticipation } from "../../domain/auction-participation/auction-participation";
import type { ParticipationEnding } from "../../domain/auction-participation/participation-ending";
import type { AuctionParticipationRepository } from "../auction-participation.repository";
import { BIDDING_LOG_EVENTS } from "../bidding.log-events";

type EndedFields = { depositId: number; accountId: number; ending: ParticipationEnding };

export class ParticipationEnder {
    constructor(
        private readonly repository: AuctionParticipationRepository,
        private readonly eventBus: EventBus,
        private readonly logger: Logger,
    ) {}

    async endAll(participations: AuctionParticipation[], ending: ParticipationEnding): Promise<void> {
        await Promise.all(participations.map((participation) => this.end(participation, ending)));
    }

    private async end(participation: AuctionParticipation, ending: ParticipationEnding): Promise<void> {
        participation.end(ending);
        const fields = { depositId: participation.getId(), accountId: participation.getAccountId(), ending };
        await this.forget(fields);
        this.logger.info(BIDDING_LOG_EVENTS.PARTICIPATION_ENDED, fields);
        await this.eventBus.publish(participation.pullDomainEvents());
    }

    private async forget(fields: EndedFields): Promise<void> {
        try {
            await this.repository.removeByAuctionId(new AuctionId(fields.depositId));
        } catch (error: unknown) {
            this.logger.error(BIDDING_LOG_EVENTS.PARTICIPATION_UNREMOVED, fields, error);
        }
    }
}
