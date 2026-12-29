import { AccountId } from "@/contexts/shared-kernel/domain/account-id";
import { BiddingPauseChangedEvent } from "@/contexts/shared-kernel/events/bidding-pause-changed.event";
import type { Clock } from "@/packages/application/clock";
import type { EventBus } from "@/packages/application/event-bus";
import type { Logger } from "@/packages/application/logger";
import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import { AccountNotFoundError } from "../../domain/account/errors/account-not-found.error";
import type { AccountRepository } from "../account.repository";
import type { BiddingPauseRepository } from "../bidding-pause.repository";
import { BIDDING_LOG_EVENTS } from "../bidding.log-events";
import { ToggleBiddingCommand } from "./toggle-bidding.command";

export class ToggleBiddingCommandHandler implements CommandHandler<ToggleBiddingCommand> {
    constructor(
        private readonly accounts: AccountRepository,
        private readonly pauses: BiddingPauseRepository,
        private readonly integrationBus: EventBus,
        private readonly clock: Clock,
        private readonly logger: Logger,
    ) {}

    subscribedTo(): string {
        return ToggleBiddingCommand.COMMAND_NAME;
    }

    async handle({ accountId, paused }: ToggleBiddingCommand): Promise<void> {
        const id = new AccountId(accountId);
        if (!(await this.accounts.findById(id))) throw new AccountNotFoundError(accountId);
        const at = this.clock.now();
        const current = this.pauses.findByAccountId(id);
        const next = current.switchTo(paused, at);
        if (next.equals(current)) return;
        await this.pauses.save(id, next);
        this.logger.info(paused ? BIDDING_LOG_EVENTS.BIDDING_PAUSED : BIDDING_LOG_EVENTS.BIDDING_RESUMED, {
            accountId,
        });
        await this.integrationBus.publish([new BiddingPauseChangedEvent({ accountId, ...next.getValue(), at })]);
    }
}
