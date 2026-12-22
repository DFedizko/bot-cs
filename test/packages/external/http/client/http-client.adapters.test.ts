import { HttpClientFactoryAdapter } from "@/packages/external/http/client/http-client.factory.adapter";
import { HttpServerBunAdapter } from "@/packages/external/http/server/http-server.bun-adapter";
import type { HttpServer } from "@/packages/infrastructure/http/http-server";
import { HttpError } from "@/packages/infrastructure/http/errors/http.error";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { listenOnAnyPort } from "@/packages/external/http/__builders__/any-port.builder";
import { HttpClientLoggingDecorator } from "@/packages/infrastructure/http/http-client.logging-decorator";
import { StopwatchFakeAdapter } from "@/packages/external/clock/stopwatch.fake-adapter";
import { pinoLines } from "@/packages/external/logging/__builders__/pino-lines.builder";

const UNREACHABLE_URL = "http://localhost:0";
const PATH = "/bid";
const NO_KEEP_ALIVE = { keepAlive: false };
const TIME_LIMIT_MS = 50;
const PIECE_EVERY_MS = 10;
const ONE_PIECE = new TextEncoder().encode("a");
const ANY_PORT = 0;
const API_KEY = "fake-api-key-123";
const SESSION_COOKIE = "session=fake-session-456";
const EVENTS = { call: "foo.call", callFailed: "foo.call_failed" };

let httpServer: HttpServer;
let trickleServer: Bun.Server<undefined> | undefined;
let trickling: Timer | undefined;

describe.each([["fetch" as const], ["axios" as const]])("HttpClient %s adapter", (provider) => {
    const clientFor = (url: string) => new HttpClientFactoryAdapter(provider).create(url, NO_KEEP_ALIVE);
    const loggedClientFor = (url: string) => {
        const { logger, lines } = pinoLines();
        const client = new HttpClientFactoryAdapter(provider).create(url, {
            ...NO_KEEP_ALIVE,
            defaultHeaders: { Authorization: `Bearer ${API_KEY}` },
        });
        return { lines, client: new HttpClientLoggingDecorator(client, logger, new StopwatchFakeAdapter(), EVENTS) };
    };

    beforeEach(() => {
        httpServer = new HttpServerBunAdapter();
    });

    afterEach(async () => {
        await httpServer.close();
        clearInterval(trickling);
        await trickleServer?.stop(true);
        trickleServer = undefined;
    });

    it("Should report the status of a successful response", async () => {
        httpServer.post(PATH, () => ({ status: HttpStatus.CREATED, body: { success: true } }));
        const client = clientFor(`http://localhost:${listenOnAnyPort(httpServer)}`);
        const statuses: HttpStatus[] = [];

        await client.post(PATH, { body: {}, onStatus: (status) => statuses.push(status) });

        expect(statuses).toEqual([HttpStatus.CREATED]);
    });

    it("Should fail with an error that got no response, keeping its cause", async () => {
        const failure = await clientFor(UNREACHABLE_URL)
            .get(PATH)
            .catch((error: unknown) => error);

        expect(failure).toMatchObject({ responded: false, cause: expect.any(Error) });
        expect(failure).toBeInstanceOf(HttpError);
    });

    it("Should give up, as a call that got no response, on an answer slower than its time limit", async () => {
        httpServer.post(PATH, () => new Promise(() => {}));
        const client = clientFor(`http://localhost:${listenOnAnyPort(httpServer)}`);

        const failure = await client
            .post(PATH, { body: {}, timeoutMs: TIME_LIMIT_MS })
            .catch((error: unknown) => error);

        expect(failure).toMatchObject({ responded: false });
    });

    it("Should give up on an answer that trickles past its time limit", async () => {
        const trickle = new ReadableStream({
            start: (stream) => {
                stream.enqueue(ONE_PIECE);
                trickling = setInterval(() => stream.enqueue(ONE_PIECE), PIECE_EVERY_MS);
            },
            cancel: () => clearInterval(trickling),
        });
        trickleServer = Bun.serve({ port: ANY_PORT, fetch: () => new Response(trickle) });

        const failure = await clientFor(trickleServer.url.origin)
            .get(PATH, { timeoutMs: TIME_LIMIT_MS })
            .catch((error: unknown) => error);

        expect(failure).toMatchObject({ responded: false });
    });

    it("Should keep a refused response marked as answered", async () => {
        httpServer.post(PATH, () => ({ status: HttpStatus.BAD_REQUEST, body: { success: false } }));
        const client = clientFor(`http://localhost:${listenOnAnyPort(httpServer)}`);

        const failure = await client.post(PATH, { body: {} }).catch((error: unknown) => error);

        expect(failure).toMatchObject({ responded: true, httpStatus: HttpStatus.BAD_REQUEST });
    });

    it("Should log a refused call with neither the API key nor the session cookie", async () => {
        httpServer.post(PATH, () => ({
            status: HttpStatus.BAD_REQUEST,
            headers: { "set-cookie": SESSION_COOKIE },
            body: { success: false },
        }));
        const { client, lines } = loggedClientFor(`http://localhost:${listenOnAnyPort(httpServer)}`);

        await client.post(PATH, { body: {} }).catch(() => {});

        expect(JSON.stringify(lines())).not.toMatch(new RegExp(`${API_KEY}|${SESSION_COOKIE}`));
    });

    it("Should log a call that got no response without the API key", async () => {
        const { client, lines } = loggedClientFor(UNREACHABLE_URL);

        await client.get(PATH).catch(() => {});

        expect(JSON.stringify(lines())).not.toContain(API_KEY);
    });
});
