import { LoggerInMemory } from "@/packages/infrastructure/logger/logger.in-memory";
import { LogContextAlsAdapter } from "@/packages/external/logging/log-context.als-adapter";

const EVENT = "bid.placed";
const OTHER_EVENT = "bid.rejected";
const ACCOUNT_ID = 303119;
const DEPOSIT_ID = 9001;
const BID_VALUE = 1250;
const FAILURE = new Error("Bad request");

describe("LoggerInMemory", () => {
    it("Should record an event with its level and fields", () => {
        const logger = new LoggerInMemory();

        logger.info(EVENT, { bidValue: BID_VALUE });

        expect(logger.entries).toEqual([{ level: "info", event: EVENT, fields: { bidValue: BID_VALUE } }]);
    });

    it("Should record the error of a failure", () => {
        const logger = new LoggerInMemory();

        logger.error(OTHER_EVENT, {}, FAILURE);

        expect(logger.entries[0].error).toBe(FAILURE);
    });

    it("Should record each level", () => {
        const logger = new LoggerInMemory();

        [logger.debug, logger.info, logger.warn, logger.error].forEach((write) => write.call(logger, EVENT));

        expect(logger.entries.map((entry) => entry.level)).toEqual(["debug", "info", "warn", "error"]);
    });

    it("Should find the entries of an event", () => {
        const logger = new LoggerInMemory();
        logger.info(EVENT);
        logger.warn(OTHER_EVENT);

        const found = logger.entriesOf(OTHER_EVENT);

        expect(found.map((entry) => entry.level)).toEqual(["warn"]);
    });

    it("Should add the fields of a child to each of its entries", () => {
        const logger = new LoggerInMemory();

        logger.child({ accountId: ACCOUNT_ID }).info(EVENT, { bidValue: BID_VALUE });

        expect(logger.entries[0].fields).toEqual({ accountId: ACCOUNT_ID, bidValue: BID_VALUE });
    });

    it("Should add the fields of the current log context", () => {
        const context = new LogContextAlsAdapter();
        const logger = new LoggerInMemory(context);

        context.run({ depositId: DEPOSIT_ID }, () => logger.info(EVENT));

        expect(logger.entries[0].fields).toMatchObject({ depositId: DEPOSIT_ID });
    });
});
