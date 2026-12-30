import { AccountId } from "@/contexts/shared-kernel/domain/account-id";
import { BiddingPauseChangedEvent } from "@/contexts/shared-kernel/events/bidding-pause-changed.event";
import type { Clock } from "@/packages/application/clock";
import type { EventBus } from "@/packages/application/event-bus";
import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import type { BiddingPauseRepository } from "../bidding-pause.repository";
import { AnnouncePauseCommand } from "./announce-pause.command";

export class AnnouncePauseCommandHandler implements CommandHandler<AnnouncePauseCommand> {
    constructor(
        private readonly pauses: BiddingPauseRepository.FindByAccountId,
        private readonly integrationBus: EventBus,
        private readonly clock: Clock,
    ) {}

    subscribedTo(): string {
        return AnnouncePauseCommand.COMMAND_NAME;
    }

    async handle({ accountId }: AnnouncePauseCommand): Promise<void> {
        const pause = this.pauses.findByAccountId(new AccountId(accountId));
        if (!pause.isActive()) return;
        const { paused, since } = pause.getValue();
        const at = since ?? this.clock.now();
        await this.integrationBus.publish([new BiddingPauseChangedEvent({ accountId, paused, since, at })]);
    }
}
