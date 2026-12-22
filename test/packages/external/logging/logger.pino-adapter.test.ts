import pino, { type DestinationStream } from "pino";
import { LoggerPinoAdapter } from "@/packages/external/logging/logger.pino-adapter";
import { LogContextAlsAdapter } from "@/packages/external/logging/log-context.als-adapter";
import { HttpError } from "@/packages/infrastructure/http/errors/http.error";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { pinoLines } from "./__builders__/pino-lines.builder";

const EVENT = "bid.placed";
const WARN_LEVEL = 40;
const DEPOSIT_ID = 9001;
const ACCOUNT_ID = 303119;
const BID_VALUE = 1250;
const RESPONSE_BODY = { success: false, message: "Bid too low", data: { next_bid: 1263 } };
const FAILURE_MESSAGE = "Request failed with status code 400";
const CAUSE_MESSAGE = "socket hang up";

describe("LoggerPinoAdapter", () => {
    it("Should write one JSON line with the event and its fields", () => {
        const { logger, lines } = pinoLines();

        logger.info(EVENT, { bidValue: BID_VALUE });

        expect(lines()[0]).toMatchObject({ event: EVENT, bidValue: BID_VALUE });
    });

    it("Should name the severity of each line", () => {
        const { logger, lines } = pinoLines();

        logger.warn(EVENT);

        expect(lines()[0].severity).toBe("warn");
    });

    it("Should keep the numeric level the transports route by", () => {
        const { logger, lines } = pinoLines();

        logger.warn(EVENT);

        expect(lines()[0].level).toBe(WARN_LEVEL);
    });

    it("Should write the time of each line in ISO 8601", () => {
        const { logger, lines } = pinoLines();

        logger.info(EVENT);
        const time = String(lines()[0].time);

        expect(new Date(time).toISOString()).toBe(time);
    });

    it("Should leave out the lines below its level", () => {
        const { logger, lines } = pinoLines({ level: "info" });

        logger.debug(EVENT);

        expect(lines()).toEqual([]);
    });

    it("Should write the debug lines when its level is debug", () => {
        const { logger, lines } = pinoLines({ level: "debug" });

        logger.debug(EVENT);

        expect(lines()).toHaveLength(1);
    });

    it("Should add the fields of the log context", () => {
        const context = new LogContextAlsAdapter();
        const { logger, lines } = pinoLines({ context });

        context.run({ depositId: DEPOSIT_ID }, () => logger.info(EVENT));

        expect(lines()[0]).toMatchObject({ depositId: DEPOSIT_ID, traceId: expect.any(String) });
    });

    it("Should add the fields of a child to its lines", () => {
        const { logger, lines } = pinoLines();

        logger.child({ accountId: ACCOUNT_ID }).info(EVENT);

        expect(lines()[0]).toMatchObject({ accountId: ACCOUNT_ID });
    });

    it("Should write an error with its name, message and stack", () => {
        const { logger, lines } = pinoLines();

        logger.error(EVENT, {}, new Error(FAILURE_MESSAGE));

        expect(lines()[0].err).toMatchObject({
            type: "Error",
            message: FAILURE_MESSAGE,
            stack: expect.stringContaining(FAILURE_MESSAGE),
        });
    });

    it("Should write the cause of an error", () => {
        const { logger, lines } = pinoLines();

        logger.warn(EVENT, {}, new Error(FAILURE_MESSAGE, { cause: new Error(CAUSE_MESSAGE) }));

        expect(lines()[0].err).toMatchObject({ cause: { message: CAUSE_MESSAGE } });
    });

    it("Should write the full response body of an HTTP error", () => {
        const { logger, lines } = pinoLines();
        const error = new HttpError({ status: HttpStatus.BAD_REQUEST, responseBody: RESPONSE_BODY });

        logger.warn(EVENT, {}, error);

        expect(lines()[0].err).toMatchObject({ httpStatus: HttpStatus.BAD_REQUEST, responseBody: RESPONSE_BODY });
    });

    it("Should write a thrown value that is not an error", () => {
        const { logger, lines } = pinoLines();

        logger.error(EVENT, {}, FAILURE_MESSAGE);

        expect(lines()[0].err).toBe(FAILURE_MESSAGE);
    });

    it("Should be the adapter behind the logger port", () => {
        const { logger } = pinoLines();

        expect(logger).toBeInstanceOf(LoggerPinoAdapter);
    });

    it("Should flush its destination", async () => {
        const flush = jest.fn((done: () => void) => done());
        const logger = new LoggerPinoAdapter(
            pino({}, { write: () => undefined, flush } as unknown as DestinationStream),
        );

        await logger.flush();

        expect(flush).toHaveBeenCalledTimes(1);
    });

    it("Should write no status for an HTTP error that got no response", () => {
        const { logger, lines } = pinoLines();

        logger.error(EVENT, {}, new HttpError({ message: "socket hang up", responded: false }));

        expect(lines()[0].err).not.toHaveProperty("httpStatus");
    });
});
