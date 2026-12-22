import { HttpErrorMapperLoggingDecorator } from "@/packages/infrastructure/http/http-error.mapper.logging-decorator";
import { HttpErrorMapperByErrorClass } from "@/packages/infrastructure/http/http-error.mapper.by-error-class";
import { LoggerInMemory } from "@/packages/infrastructure/logger/logger.in-memory";
import { PACKAGES_LOG_EVENTS } from "@/packages/application/log-events";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { EmptyStringError } from "@/packages/error/empty-string.error";
import { FooInternalError } from "./__stubs__/foo.errors";

const createMapper = (logger: LoggerInMemory) =>
    new HttpErrorMapperLoggingDecorator(new HttpErrorMapperByErrorClass(), logger);

describe("HttpErrorMapperLoggingDecorator", () => {
    it("Should log an error mapped to a server error at error", () => {
        const logger = new LoggerInMemory();
        const error = new TypeError("Cannot read properties of undefined");

        createMapper(logger).map(error);

        expect(logger.entriesOf(PACKAGES_LOG_EVENTS.API_REQUEST_FAILED)).toEqual([
            { level: "error", event: PACKAGES_LOG_EVENTS.API_REQUEST_FAILED, fields: {}, error },
        ]);
    });

    it("Should log a thrown value that is not an error", () => {
        const logger = new LoggerInMemory();

        createMapper(logger).map("boom");

        expect(logger.entries[0].error).toBe("boom");
    });

    it("Should not log an error mapped to a client error", () => {
        const logger = new LoggerInMemory();

        createMapper(logger).map(new EmptyStringError());

        expect(logger.entries).toEqual([]);
    });

    it("Should answer with the response of the decorated mapper", () => {
        const logger = new LoggerInMemory();

        const response = createMapper(logger).map(new FooInternalError());

        expect(response.status).toBe(HttpStatus.INTERNAL_SERVER_ERROR);
    });
});
