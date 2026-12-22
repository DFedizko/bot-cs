import { HttpClientFactoryAdapter } from "@/packages/external/http/client/http-client.factory.adapter";
import { HttpServerBunAdapter } from "@/packages/external/http/server/http-server.bun-adapter";
import type { HttpServer } from "@/packages/infrastructure/http/http-server";
import { HttpError } from "@/packages/infrastructure/http/errors/http.error";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { listenOnAnyPort } from "@/packages/external/http/__builders__/any-port.builder";

const UNREACHABLE_URL = "http://localhost:0";
const PATH = "/bid";
const NO_KEEP_ALIVE = { keepAlive: false };

let httpServer: HttpServer;

describe.each([["fetch" as const], ["axios" as const]])("HttpClient %s adapter", (provider) => {
    const clientFor = (url: string) => new HttpClientFactoryAdapter(provider).create(url, NO_KEEP_ALIVE);

    beforeEach(() => {
        httpServer = new HttpServerBunAdapter();
    });

    afterEach(async () => {
        await httpServer.close();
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

    it("Should keep a refused response marked as answered", async () => {
        httpServer.post(PATH, () => ({ status: HttpStatus.BAD_REQUEST, body: { success: false } }));
        const client = clientFor(`http://localhost:${listenOnAnyPort(httpServer)}`);

        const failure = await client.post(PATH, { body: {} }).catch((error: unknown) => error);

        expect(failure).toMatchObject({ responded: true, httpStatus: HttpStatus.BAD_REQUEST });
    });
});
