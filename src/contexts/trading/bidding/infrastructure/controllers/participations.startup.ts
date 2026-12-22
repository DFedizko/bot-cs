import type { CommandBus } from "@/packages/application/command-bus";
import type { Logger } from "@/packages/application/logger";
import type { CommandDispatcher } from "@/packages/infrastructure/command-bus/command-dispatcher";
import type { Timer } from "@/packages/infrastructure/deferred-command/timer";
import { BIDDING_LOG_EVENTS } from "../../application/bidding.log-events";
import { SweepParticipationsCommand } from "../../application/end-auction-participation/sweep-participations.command";
import { ResumeParticipationsCommand } from "../../application/resume-participations/resume-participations.command";

export class ParticipationsStartup {
    static readonly SWEEP_INTERVAL_MS = 60_000;
    static readonly RETRY_DELAY_MS = 5_000;
    static readonly MAX_ATTEMPTS = 5;

    constructor(
        private readonly commandBus: CommandBus,
        private readonly dispatcher: CommandDispatcher,
        private readonly timer: Timer,
        private readonly logger: Logger,
    ) {}

    async start(accountId: number): Promise<void> {
        this.scheduleSweep(accountId);
        await this.resume(accountId, ParticipationsStartup.MAX_ATTEMPTS);
    }

    private scheduleSweep(accountId: number): void {
        this.timer.defer(() => this.sweep(accountId), ParticipationsStartup.SWEEP_INTERVAL_MS);
    }

    private sweep(accountId: number): void {
        this.scheduleSweep(accountId);
        void this.dispatcher.dispatch(new SweepParticipationsCommand(), { accountId });
    }

    private async resume(accountId: number, attempts: number): Promise<void> {
        try {
            await this.commandBus.dispatch(new ResumeParticipationsCommand(accountId));
        } catch (error: unknown) {
            this.retry(accountId, attempts - 1, error);
        }
    }

    private retry(accountId: number, attemptsLeft: number, error: unknown): void {
        this.logger.error(BIDDING_LOG_EVENTS.PARTICIPATIONS_UNRESUMED, { accountId, attemptsLeft }, error);
        if (attemptsLeft === 0) return;
        this.timer.defer(() => void this.resume(accountId, attemptsLeft), ParticipationsStartup.RETRY_DELAY_MS);
    }
}
