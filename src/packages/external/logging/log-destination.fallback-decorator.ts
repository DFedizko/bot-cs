import type { DestinationStream } from "pino";

type Flush = (done: (error?: unknown) => void) => void;
type Listener = (error?: unknown) => void;
type Destination = DestinationStream & { flush?: Flush; on(event: string, listener: Listener): unknown };

export type LogFallback = {
    openFallback: () => Destination;
    report: (error: unknown) => void;
    whenConfirmed: (confirm: () => void) => void;
};

export class LogDestinationFallbackDecorator implements DestinationStream {
    private static readonly ERROR = "error";
    private static readonly MAX_UNCONFIRMED = 10_000;
    private current: Destination;
    private unconfirmed: string[] | undefined = [];
    private failed = false;

    constructor(
        primary: Destination,
        private readonly fallback: LogFallback,
    ) {
        this.current = primary;
        primary.on(LogDestinationFallbackDecorator.ERROR, (error) => this.fallBack(error));
        fallback.whenConfirmed(() => (this.unconfirmed = undefined));
    }

    write(line: string): void {
        if (this.failed) return this.writeOrDrop(line);
        const kept = this.keepUntilReady(line);
        try {
            this.current.write(line);
        } catch (error: unknown) {
            this.fallBack(error);
            if (!kept) this.writeOrDrop(line);
        }
    }

    flush(done: () => void): void {
        if (!this.current.flush) return done();
        this.current.flush((error) => {
            if (error) this.fallBack(error);
            done();
        });
    }

    private keepUntilReady(line: string): boolean {
        if (!this.unconfirmed || this.unconfirmed.length >= LogDestinationFallbackDecorator.MAX_UNCONFIRMED)
            return false;
        this.unconfirmed.push(line);
        return true;
    }

    private fallBack(error: unknown): void {
        if (this.failed) return;
        this.failed = true;
        this.current = this.fallback.openFallback();
        this.current.on(LogDestinationFallbackDecorator.ERROR, () => undefined);
        this.fallback.report(error);
        this.replayUnconfirmed();
    }

    private replayUnconfirmed(): void {
        const lines = this.unconfirmed ?? [];
        this.unconfirmed = undefined;
        lines.forEach((line) => this.writeOrDrop(line));
    }

    private writeOrDrop(line: string): void {
        try {
            this.current.write(line);
        } catch {
            return;
        }
    }
}
