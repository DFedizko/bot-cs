import type { CommandDispatcher } from "@/packages/infrastructure/command-bus/command-dispatcher";
import type { Timer } from "@/packages/infrastructure/deferred-command/timer";
import { ResynchronizeAccountCommand } from "../../application/synchronize-account/resynchronize-account.command";

export class AccountSyncStartup {
    static readonly DEFAULT_INTERVAL_SECONDS = 300;
    private static readonly MS_PER_SECOND = 1000;

    constructor(
        private readonly dispatcher: CommandDispatcher,
        private readonly timer: Timer,
        private readonly intervalSeconds: number = AccountSyncStartup.DEFAULT_INTERVAL_SECONDS,
    ) {}

    start(accountId: number): void {
        const intervalMs = this.intervalSeconds * AccountSyncStartup.MS_PER_SECOND;
        this.timer.defer(() => this.resynchronize(accountId), intervalMs);
    }

    private resynchronize(accountId: number): void {
        this.start(accountId);
        void this.dispatcher.dispatch(new ResynchronizeAccountCommand(accountId), { accountId });
    }
}
