import { HttpClientLoggingDecorator } from "@/packages/infrastructure/http/http-client.logging-decorator";
import { LoggerInMemory } from "@/packages/infrastructure/logger/logger.in-memory";
import { HttpError } from "@/packages/infrastructure/http/errors/http.error";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { HttpMethod } from "@/packages/infrastructure/http/http-method";
import { FAKE_ELAPSED_MS, StopwatchFakeAdapter } from "@/packages/external/clock/stopwatch.fake-adapter";
import { FooHttpClient } from "./__stubs__/foo.http-client";
import { pinoLines } from "@/packages/external/logging/__builders__/pino-lines.builder";

const EVENTS = { call: "foo.call", callFailed: "foo.call_failed" };
const PATH = "/trading/deposit/9001/bid";
const REQUEST_BODY = { bid_value: 1250 };
const RESPONSE_BODY = { success: true, auction_data: { id: 9001 } };
const REFUSAL_BODY = { success: false, message: "Bid too low", data: { next_bid: 1263 } };
const SENTINEL = "sentinel-secret";
const SESSION_METADATA = {
    socket_token: SENTINEL,
    socket_signature: SENTINEL,
    user: {
        id: 12345678,
        steam_api_key: SENTINEL,
        user_hash: SENTINEL,
        registration_ip: SENTINEL,
        extra_cred: { value: SENTINEL },
        session: { id: SENTINEL },
        steam_trade_url: `https://steamcommunity.com/tradeoffer/new/?partner=4000000001&token=${SENTINEL}`,
    },
};
const NETWORK_CODE = "ECONNRESET";
const networkFailure = () =>
    new HttpError({
        message: "socket hang up",
        responded: false,
        cause: Object.assign(new Error(), { code: NETWORK_CODE }),
    });
const refusal = (status: HttpStatus) => new HttpError({ status, responseBody: REFUSAL_BODY });

const decorate = (answer: () => Promise<unknown>, status?: HttpStatus) => {
    const logger = new LoggerInMemory();
    const client = new HttpClientLoggingDecorator(
        new FooHttpClient(answer, status),
        logger,
        new StopwatchFakeAdapter(),
        EVENTS,
    );
    return { logger, client };
};

describe("HttpClientLoggingDecorator", () => {
    it("Should answer what the decorated client answers", async () => {
        const { client } = decorate(async () => RESPONSE_BODY);

        const response = await client.post(PATH, { body: REQUEST_BODY });

        expect(response).toEqual(RESPONSE_BODY);
    });

    it("Should log each call at debug with its method, path, latency and bodies", async () => {
        const { logger, client } = decorate(async () => RESPONSE_BODY);

        await client.post(PATH, { body: REQUEST_BODY });

        expect(logger.entries).toEqual([
            {
                level: "debug",
                event: EVENTS.call,
                fields: {
                    method: HttpMethod.POST,
                    path: PATH,
                    latencyMs: FAKE_ELAPSED_MS,
                    requestBody: REQUEST_BODY,
                    responseBody: RESPONSE_BODY,
                },
            },
        ]);
    });

    it("Should log a refused call at warn with its status, latency and full response body", async () => {
        const error = refusal(HttpStatus.BAD_REQUEST);
        const { logger, client } = decorate(() => Promise.reject(error));

        await client.post(PATH, { body: REQUEST_BODY }).catch(() => {});

        expect(logger.entriesOf(EVENTS.callFailed)).toEqual([
            {
                level: "warn",
                event: EVENTS.callFailed,
                fields: {
                    method: HttpMethod.POST,
                    path: PATH,
                    status: HttpStatus.BAD_REQUEST,
                    latencyMs: FAKE_ELAPSED_MS,
                    requestBody: REQUEST_BODY,
                    responseBody: REFUSAL_BODY,
                },
                error,
            },
        ]);
    });

    it("Should log a rate limited call at warn", async () => {
        const { logger, client } = decorate(() => Promise.reject(refusal(HttpStatus.TOO_MANY_REQUESTS)));

        await client.get(PATH).catch(() => {});

        expect(logger.entries[0]).toMatchObject({ level: "warn", fields: { status: HttpStatus.TOO_MANY_REQUESTS } });
    });

    it("Should log a server failure at error", async () => {
        const { logger, client } = decorate(() => Promise.reject(refusal(HttpStatus.INTERNAL_SERVER_ERROR)));

        await client.get(PATH).catch(() => {});

        expect(logger.entries[0].level).toBe("error");
    });

    it("Should log a failure with no response at error", async () => {
        const { logger, client } = decorate(() => Promise.reject(new Error("socket hang up")));

        await client.delete(PATH).catch(() => {});

        expect(logger.entries[0]).toMatchObject({ level: "error", fields: { method: HttpMethod.DELETE } });
    });

    it("Should log the status of a successful call", async () => {
        const { logger, client } = decorate(async () => RESPONSE_BODY, HttpStatus.CREATED);

        await client.post(PATH, { body: REQUEST_BODY });

        expect(logger.entries[0].fields).toMatchObject({ status: HttpStatus.CREATED });
    });

    it("Should log a call that got no response with its network error and no status", async () => {
        const { logger, client } = decorate(() => Promise.reject(networkFailure()));

        await client.get(PATH).catch(() => {});

        expect(logger.entries[0]).toMatchObject({ level: "error", fields: { networkError: NETWORK_CODE } });
        expect(logger.entries[0].fields).not.toHaveProperty("status");
    });

    it("Should rethrow the failure", async () => {
        const error = refusal(HttpStatus.BAD_REQUEST);
        const { client } = decorate(() => Promise.reject(error));

        const calling = client.patch(PATH);

        await expect(calling).rejects.toBe(error);
    });

    it("Should write none of the marketplace session's secrets through the real log options", async () => {
        const { logger, lines } = pinoLines();
        const client = new HttpClientLoggingDecorator(
            new FooHttpClient(async () => SESSION_METADATA),
            logger,
            new StopwatchFakeAdapter(),
            EVENTS,
        );

        await client.get(PATH);

        expect(JSON.stringify(lines())).not.toContain(SENTINEL);
    });
});
