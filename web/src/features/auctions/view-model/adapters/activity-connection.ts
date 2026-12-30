import type { HttpClient } from "@/shared/lib/http/http-client";
import { HttpError } from "@/shared/lib/http/http-error";
import type { ActivityWatcher } from "../ports/activity-stream";
import type { Cancel, PageClock } from "../ports/page-clock";
import { ENTRY_SHAPES } from "./activity-shapes";
import { readActivityMessage } from "./read-activity-message";

type ConnectionTools = { http: HttpClient; clock: PageClock; open: () => EventSource };

export class ActivityConnection {
    static readonly SILENCE_LIMIT_MS = 30_000;
    static readonly SESSION_LIMIT_MS = 10_000;
    static readonly FIRST_RETRY_MS = 1_000;
    static readonly LONGEST_RETRY_MS = 15_000;
    private static readonly RETRY_GROWTH = 2;
    private static readonly SESSION_PATH = "/auth/session";
    private static readonly MESSAGE_NAMES = ["state", "heartbeat", ...Object.keys(ENTRY_SHAPES)];
    private source: EventSource | null = null;
    private attempt = 0;
    private isStopped = false;
    private cancelSilence: Cancel = () => undefined;
    private cancelRetry: Cancel = () => undefined;

    constructor(
        private readonly tools: ConnectionTools,
        private readonly watcher: ActivityWatcher,
    ) {}

    start(): void {
        const source = this.tools.open();
        this.source = source;
        ActivityConnection.MESSAGE_NAMES.forEach((name) => source.addEventListener(name, this.receive));
        source.onopen = () => this.confirmOpen();
        source.onerror = () => this.noteError(source);
        this.awaitNews();
    }

    stop(): void {
        this.isStopped = true;
        this.disconnect();
    }

    private readonly receive = ({ type, data, lastEventId }: MessageEvent<string>): void => {
        this.awaitNews();
        const message = readActivityMessage({ id: lastEventId, name: type, data });
        if (message) this.watcher.onMessage(message);
    };

    private awaitNews(): void {
        this.cancelSilence();
        this.cancelSilence = this.tools.clock.after(ActivityConnection.SILENCE_LIMIT_MS, () => this.reconnect());
    }

    private confirmOpen(): void {
        this.attempt = 0;
        this.watcher.onOpen();
    }

    private noteError(source: EventSource): void {
        if (source.readyState === source.CLOSED) this.reconnect();
        else this.tellLost();
    }

    private reconnect(): void {
        this.disconnect();
        this.tellLost();
        void this.retryWhileSignedIn();
    }

    private disconnect(): void {
        this.cancelSilence();
        this.cancelRetry();
        this.source?.close();
    }

    private tellLost(): void {
        this.attempt += 1;
        this.watcher.onLost(this.attempt);
    }

    private async retryWhileSignedIn(): Promise<void> {
        const hasEnded = await Promise.race([this.hasSessionEnded(), this.stopWaiting()]);
        this.cancelRetry();
        if (hasEnded || this.isStopped) return;
        this.cancelRetry = this.tools.clock.after(this.retryDelay(), () => this.start());
    }

    private async hasSessionEnded(): Promise<boolean> {
        try {
            await this.tools.http.get(ActivityConnection.SESSION_PATH);
            return false;
        } catch (error: unknown) {
            return error instanceof HttpError && error.status === HttpError.UNAUTHENTICATED;
        }
    }

    private stopWaiting(): Promise<boolean> {
        return new Promise((resolve) => {
            this.cancelRetry = this.tools.clock.after(ActivityConnection.SESSION_LIMIT_MS, () => resolve(false));
        });
    }

    private retryDelay(): number {
        const growth = ActivityConnection.RETRY_GROWTH ** (this.attempt - 1);
        return Math.min(ActivityConnection.FIRST_RETRY_MS * growth, ActivityConnection.LONGEST_RETRY_MS);
    }
}
