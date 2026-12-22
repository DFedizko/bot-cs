import { EventEmitter } from "node:events";
import { LogDestinationFallbackDecorator } from "@/packages/external/logging/log-destination.fallback-decorator";

const LINE = '{"event":"bid.placed"}\n';
const BROKEN = new Error("EACCES: permission denied, open 'logs/bot.log'");

class StreamFake extends EventEmitter {
    readonly lines: string[] = [];
    flushes = 0;

    constructor(
        private readonly broken = false,
        private readonly flushError?: Error,
    ) {
        super();
    }

    write(line: string): void {
        if (this.broken) throw BROKEN;
        this.lines.push(line);
    }

    flush(done: (error?: Error) => void): void {
        this.flushes += 1;
        done(this.flushError);
    }
}

const decorate = (primary = new StreamFake(), fallback = new StreamFake()) => {
    const reports: unknown[] = [];
    const confirmations: (() => void)[] = [];
    const destination = new LogDestinationFallbackDecorator(primary, {
        openFallback: () => fallback,
        report: (error) => reports.push(error),
        whenConfirmed: (confirm) => confirmations.push(confirm),
    });
    const confirm = () => confirmations.forEach((confirmation) => confirmation());
    return { primary, fallback, reports, destination, confirm };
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

    it("Should never throw when the fallback breaks too", () => {
        const { destination } = decorate(new StreamFake(true), new StreamFake(true));

        const writing = () => destination.write(LINE);

        expect(writing).not.toThrow();
    });

    it("Should survive an error the fallback emits", () => {
        const { primary, fallback } = decorate();
        primary.emit("error", BROKEN);

        const failing = () => fallback.emit("error", BROKEN);

        expect(failing).not.toThrow();
    });

    it("Should replay to the fallback the lines written before the primary was confirmed working", () => {
        const { primary, fallback, destination } = decorate();
        destination.write(LINE);

        primary.emit("error", BROKEN);

        expect(fallback.lines).toEqual([LINE]);
    });

    it("Should replay nothing the primary took once it was confirmed working", () => {
        const { primary, fallback, destination, confirm } = decorate();
        confirm();
        destination.write(LINE);

        primary.emit("error", BROKEN);

        expect(fallback.lines).toEqual([]);
    });

    it("Should replay its lines to the fallback when flushing the primary fails", () => {
        const { fallback, destination } = decorate(new StreamFake(false, BROKEN));
        destination.write(LINE);

        destination.flush(() => undefined);

        expect(fallback.lines).toEqual([LINE]);
    });
});
