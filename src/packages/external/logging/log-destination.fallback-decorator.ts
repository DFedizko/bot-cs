import type { DestinationStream } from "pino";

type Flush = (done: () => void) => void;
type Destination = DestinationStream & { flush?: Flush };
type FailingDestination = Destination & { on(event: "error", listener: (error: unknown) => void): unknown };

export class LogDestinationFallbackDecorator implements DestinationStream {
    private static readonly ERROR = "error";
    private current: Destination;
    private failed = false;

    constructor(
        primary: FailingDestination,
        private readonly openFallback: () => Destination,
        private readonly report: (error: unknown) => void,
    ) {
        this.current = primary;
        primary.on(LogDestinationFallbackDecorator.ERROR, (error) => this.fallBack(error));
    }

    write(line: string): void {
        try {
            this.current.write(line);
        } catch (error: unknown) {
            this.fallBack(error);
            this.current.write(line);
        }
    }

    flush(done: () => void): void {
        if (!this.current.flush) return done();
        this.current.flush(done);
    }

    private fallBack(error: unknown): void {
        if (this.failed) return;
        this.failed = true;
        this.current = this.openFallback();
        this.report(error);
    }
}
