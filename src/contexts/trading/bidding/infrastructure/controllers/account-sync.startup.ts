import type { CsgWsClient } from "@/contexts/trading/shared/infrastructure/csgoempire/csg.ws-client";
import type { InitEvent } from "@/contexts/trading/shared/infrastructure/csgoempire/ws-events/init";
import type { CommandDispatcher } from "@/packages/infrastructure/command-bus/command-dispatcher";
import type { Timer } from "@/packages/infrastructure/deferred-command/timer";
import { ResynchronizeAccountCommand } from "../../application/synchronize-account/resynchronize-account.command";

export class AccountSyncStartup {
    static readonly DEFAULT_INTERVAL_SECONDS = 300;
    static readonly RECONNECT_REST_MS = 30_000;
    private static readonly MS_PER_SECOND = 1000;
    private missedEvents = false;
    private online = true;
    private resting = false;

    constructor(
        private readonly dispatcher: CommandDispatcher,
        private readonly timer: Timer,
        private readonly wsClient: CsgWsClient,
        private readonly intervalSeconds: number = AccountSyncStartup.DEFAULT_INTERVAL_SECONDS,
    ) {}

    start(accountId: number): void {
        this.scheduleNext(accountId);
        this.wsClient.on("disconnect", () => this.noteLostConnection());
        this.wsClient.on("init", (session: InitEvent) => this.noteSession(accountId, session));
    }

    private scheduleNext(accountId: number): void {
        const intervalMs = this.intervalSeconds * AccountSyncStartup.MS_PER_SECOND;
        this.timer.defer(() => this.resynchronizeAndRepeat(accountId), intervalMs);
    }

    private resynchronizeAndRepeat(accountId: number): void {
        this.scheduleNext(accountId);
        this.resynchronize(accountId);
    }

    private resynchronize(accountId: number): void {
        void this.dispatcher.dispatch(new ResynchronizeAccountCommand(accountId), { accountId });
    }

    private noteLostConnection(): void {
        this.online = false;
        this.missedEvents = true;
    }

    private noteSession(accountId: number, session: InitEvent): void {
        if (!session?.authenticated) return;
        this.online = true;
        this.catchUp(accountId);
    }

    private catchUp(accountId: number): void {
        if (!this.missedEvents || !this.online || this.resting) return;
        this.missedEvents = false;
        this.resting = true;
        this.timer.defer(() => this.endRest(accountId), AccountSyncStartup.RECONNECT_REST_MS);
        this.resynchronize(accountId);
    }

    private endRest(accountId: number): void {
        this.resting = false;
        this.catchUp(accountId);
    }
}
