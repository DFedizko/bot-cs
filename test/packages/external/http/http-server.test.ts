import { HttpClientAxiosAdapter } from "@/packages/external/http/client/http-client.axios-adapter";
import type { HttpClient } from "@/packages/infrastructure/http/http-client";
import { HttpServerBunAdapter } from "@/packages/external/http/server/http-server.bun-adapter";
import { HttpServerExpressAdapter } from "@/packages/external/http/server/http-server.express-adapter";
import type { HttpServer } from "@/packages/infrastructure/http/http-server";
import { listenOnAnyPort } from "@/packages/external/http/__builders__/any-port.builder";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { ServerNotListeningError } from "@/packages/infrastructure/http/server-not-listening.error";

let httpServer: HttpServer;
let httpClient: HttpClient;

const HTML_PAGE = "<!doctype html><title>Docs</title>";
const HTML_CONTENT_TYPE = "text/html";
const REFUSAL_BODY = { success: false, message: "Bid too low", data: { next_bid: 1263 } };
const HTML_HEADERS = { "content-type": HTML_CONTENT_TYPE };

describe.each([
    ["Bun", () => new HttpServerBunAdapter()],
    ["Express", () => new HttpServerExpressAdapter()],
])("Http Server %s Adapter", (_name, createServer) => {
    const listen = (): string => {
        const url = `http://localhost:${listenOnAnyPort(httpServer)}`;
        httpClient = new HttpClientAxiosAdapter(url, { keepAlive: false });
        return url;
    };

    beforeEach(() => {
        httpServer = createServer();
    });

    afterEach(async () => {
        await httpServer.close();
    });

    it("Should register a get route", async () => {
        httpServer.get("/test", () => ({ body: { received: true } }));
        listen();
        const response = await httpClient.get<{ received: boolean }>("/test");
        expect(response.received).toBe(true);
    });
    it("Should register a post route", async () => {
        httpServer.post("/test", (req) => ({ body: req.body }));
        listen();
        const res = await httpClient.post<{ name: string }>("/test", { body: { name: "John Doe" } });
        expect(res.name).toBe("John Doe");
    });
    it("Should register a patch route", async () => {
        httpServer.patch("/test", (req) => ({ body: req.body }));
        listen();
        const res = await httpClient.patch<{ name: string }>("/test", { body: { name: "John Doe" } });
        expect(res.name).toBe("John Doe");
    });
    it("Should register a put route", async () => {
        httpServer.put("/test", (req) => ({ body: req.body }));
        listen();
        const res = await httpClient.put<{ name: string }>("/test", { body: { name: "John Doe" } });
        expect(res.name).toBe("John Doe");
    });

    it("Should register a delete route", async () => {
        httpServer.delete("/test", () => ({ body: { name: "John Doe" } }));
        listen();
        const res = await httpClient.delete<{ name: string }>("/test");
        expect(res.name).toBe("John Doe");
    });
    it("Should receive headers", async () => {
        httpServer.get("/test", (req) => {
            expect(req.headers["x-api-key"]).toBe("1");
            expect(req.headers["cache-control"]).toBe("no-cache");
            return {};
        });
        listen();
        await httpClient.get("/test", { headers: { "x-api-key": "1", "cache-control": "no-cache" } });
    });
    it("Should receive cookies", async () => {
        httpServer.get("/test", (req) => {
            expect(req.cookies).toEqual({ token: "123" });
            return {};
        });
        listen();
        await httpClient.get("/test", { headers: { cookie: "token=123" } });
    });
    it("Should set cookies and use them in subsequent requests", async () => {
        httpServer.post("/login", () => ({ cookies: { token: { value: "123123123", httpOnly: true } } }));
        httpServer.get("/test", (req) => {
            expect(req.cookies).toMatchObject({ token: "123123123" });
            return {};
        });
        listen();
        await httpClient.post("/login");
        await httpClient.get("/test");
    });
    it("Should clear cookies", async () => {
        httpServer.post("/login", () => ({ cookies: { token: { value: "123123123", httpOnly: true } } }));
        httpServer.post("/logout", (req) => {
            expect(req.cookies).toMatchObject({ token: "123123123" });
            return { clearCookies: ["token"] };
        });
        httpServer.get("/me", (req) => {
            expect(req.cookies).toMatchObject({});
            return {};
        });
        listen();
        await httpClient.post("/login");
        await httpClient.post("/logout");
        await httpClient.get("/me");
    });
    it("Should receive path params", async () => {
        httpServer.get("/test/:id", (req) => {
            expect(req.params).toMatchObject({ id: "2" });
            return {};
        });
        listen();
        await httpClient.get("/test/2");
    });
    it("Should send and receive search params", async () => {
        httpServer.get("/test", (req) => {
            expect(req.searchParams).toMatchObject({ id: "2", name: "John Doe" });
            return {};
        });
        listen();
        await httpClient.get("/test?id=2&name=John Doe");
    });
    it("Should receive every value of a search param sent more than once", async () => {
        httpServer.get("/test", ({ searchParams }) => ({ body: searchParams }));
        const url = listen();

        const response = await fetch(`${url}/test?id=2&name=John&name=Jane`);

        expect(await response.json()).toEqual({ id: "2", name: ["John", "Jane"] });
    });
    it("Should send a text body as it is", async () => {
        httpServer.get("/page", () => ({ body: HTML_PAGE, headers: HTML_HEADERS }));
        const url = listen();

        const response = await fetch(`${url}/page`);

        expect(await response.text()).toBe(HTML_PAGE);
    });
    it("Should send a text body with its content type", async () => {
        httpServer.get("/page", () => ({ body: HTML_PAGE, headers: HTML_HEADERS }));
        const url = listen();

        const response = await fetch(`${url}/page`);

        expect(response.headers.get("content-type")).toStartWith(HTML_CONTENT_TYPE);
    });
    it("Should serve on the port the system picked", async () => {
        httpServer.get("/test", () => ({ body: { received: true } }));
        const url = listen();

        const response = await fetch(`${url}/test`);

        expect(await response.json()).toEqual({ received: true });
    });
    it("Should refuse to give its port before it listens", () => {
        expect(() => httpServer.port()).toThrow(ServerNotListeningError);
    });
    it("Should execute a callback passed listing the port", (done) => {
        listenOnAnyPort(httpServer, () => done());
    });
    it("Should keep the status and full response body of a refused request", async () => {
        httpServer.post("/bid", () => ({ status: HttpStatus.BAD_REQUEST, body: REFUSAL_BODY }));
        listen();

        const refusal = await httpClient.post("/bid").catch((error: unknown) => error);

        expect(refusal).toMatchObject({ httpStatus: HttpStatus.BAD_REQUEST, responseBody: REFUSAL_BODY });
    });
    it("Should throw an error when send request to a non-existent route", async () => {
        listen();
        await expect(httpClient.get("/test")).rejects.toThrow(Error);
    });
});
