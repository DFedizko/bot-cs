import { EventEmitter } from "node:events";
import { LogDestinationFallbackDecorator } from "@/packages/external/logging/log-destination.fallback-decorator";

const LINE = '{"event":"bid.placed"}\n';
const BROKEN = new Error("EACCES: permission denied, open 'logs/bot.log'");

class StreamFake extends EventEmitter {
    readonly lines: string[] = [];
    flushes = 0;

    constructor(private readonly broken = false) {
        super();
    }

    write(line: string): void {
        if (this.broken) throw BROKEN;
        this.lines.push(line);
    }

    flush(done: () => void): void {
        this.flushes += 1;
        done();
    }
}

const decorate = (primary = new StreamFake()) => {
    const fallback = new StreamFake();
    const reports: unknown[] = [];
    const destination = new LogDestinationFallbackDecorator(
        primary,
        () => fallback,
        (error) => reports.push(error),
    );
    return { primary, fallback, reports, destination };
};

describe("LogDestinationFallbackDecorator", () => {
    it("Should write to the primary destination while it works", () => {
        const { primary, destination } = decorate();

        destination.write(LINE);

        expect(primary.lines).toEqual([LINE]);
    });

    it("Should write to the fallback once the primary destination fails", () => {
        const { primary, fallback, destination } = decorate();
        primary.emit("error", BROKEN);

        destination.write(LINE);

        expect([primary.lines, fallback.lines]).toEqual([[], [LINE]]);
    });

    it("Should report the failure only once", () => {
        const { primary, reports } = decorate();
        primary.emit("error", BROKEN);

        primary.emit("error", BROKEN);

        expect(reports).toEqual([BROKEN]);
    });

    it("Should write a line the primary destination throws on to the fallback", () => {
        const { fallback, destination } = decorate(new StreamFake(true));

        destination.write(LINE);

        expect(fallback.lines).toEqual([LINE]);
    });

    it("Should flush the destination it writes to", () => {
        const { primary, destination } = decorate();

        destination.flush(() => undefined);

        expect(primary.flushes).toBe(1);
    });
});
