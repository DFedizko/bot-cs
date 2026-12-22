import type { CommandDispatcher } from "@/packages/infrastructure/command-bus/command-dispatcher";
import type { Timer } from "@/packages/infrastructure/deferred-command/timer";
import { SweepParticipationsCommand } from "../../application/end-auction-participation/sweep-participations.command";
import { ResumeParticipationsCommand } from "../../application/resume-participations/resume-participations.command";

export class ParticipationsStartup {
    static readonly SWEEP_INTERVAL_MS = 60_000;

    constructor(
        private readonly dispatcher: CommandDispatcher,
        private readonly timer: Timer,
    ) {}

    async start(accountId: number): Promise<void> {
        this.scheduleSweep(accountId);
        await this.dispatcher.dispatch(new ResumeParticipationsCommand(accountId), { accountId });
    }

    private scheduleSweep(accountId: number): void {
        this.timer.defer(() => this.sweep(accountId), ParticipationsStartup.SWEEP_INTERVAL_MS);
    }

    private sweep(accountId: number): void {
        this.scheduleSweep(accountId);
        void this.dispatcher.dispatch(new SweepParticipationsCommand(), { accountId });
    }
}
