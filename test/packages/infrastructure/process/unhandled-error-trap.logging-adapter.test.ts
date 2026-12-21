import { EventEmitter } from "node:events";
import { LoggerInMemory } from "@/packages/infrastructure/logger/logger.in-memory";
import { PACKAGES_LOG_EVENTS } from "@/packages/application/log-events";
import { UnhandledErrorTrapLoggingAdapter } from "@/packages/infrastructure/process/unhandled-error-trap.logging-adapter";

const UNHANDLED_REJECTION = "unhandledRejection";
const FAILURE = "bid rejected";

const silentLogger = () => new LoggerInMemory();

describe("UnhandledErrorTrapLoggingAdapter", () => {
    it("Should log an unhandled rejection at error with its error", () => {
        const events = new EventEmitter();
        const logger = silentLogger();
        const error = new Error(FAILURE);
        new UnhandledErrorTrapLoggingAdapter(events, logger).install();

        events.emit(UNHANDLED_REJECTION, error);

        expect(logger.entriesOf(PACKAGES_LOG_EVENTS.UNHANDLED_REJECTION)).toEqual([
            { level: "error", event: PACKAGES_LOG_EVENTS.UNHANDLED_REJECTION, fields: {}, error },
        ]);
    });

    it("Should log an unhandled rejection that is not an error", () => {
        const events = new EventEmitter();
        const logger = silentLogger();
        new UnhandledErrorTrapLoggingAdapter(events, logger).install();

        events.emit(UNHANDLED_REJECTION, FAILURE);

        expect(logger.entries[0].error).toBe(FAILURE);
    });

    it("Should not listen before it is installed", () => {
        const events = new EventEmitter();

        new UnhandledErrorTrapLoggingAdapter(events, silentLogger());

        expect(events.listenerCount(UNHANDLED_REJECTION)).toBe(0);
    });
});
