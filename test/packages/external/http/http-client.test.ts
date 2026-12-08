import type { HttpClient } from "@/packages/infrastructure/http/http-client";
import type { HttpServer } from "@/packages/infrastructure/http/http-server";
import { listenOnAnyPort } from "@/packages/external/http/__builders__/any-port.builder";
import { HttpServerBunAdapter } from "@/packages/external/http/server/http-server.bun-adapter";
import { type Post, post } from "./__mocks__/data";
import {
    HttpClientFactoryAdapter,
    type HttpClientProvider,
} from "@/packages/external/http/client/http-client.factory.adapter";

let httpClient: HttpClient;
let httpServer: HttpServer;

describe.each([["Fetch"], ["Axios"]])("Http Client %s Adapter", (name) => {
    const listen = (): void => {
        const port = listenOnAnyPort(httpServer);
        httpClient = new HttpClientFactoryAdapter(name.toLowerCase() as HttpClientProvider).create(
            `http://localhost:${port}`,
            {
                keepAlive: false,
                defaultHeaders: { "x-api-key": "1" },
            },
        );
    };

    beforeEach(() => {
        httpServer = new HttpServerBunAdapter();
    });

    afterEach(async () => await httpServer.close());

    it("GET", async () => {
        httpServer.get("/posts/1", () => ({ body: post }));
        listen();
        const data = await httpClient.get<Post>("/posts/1");
        expect(data).toMatchObject(post);
    });
    it("POST", async () => {
        httpServer.post("/posts", (req) => {
            const { body, title, userId } = req.body as Omit<Post, "id">;
            return { body: { id: 1, userId, body, title } };
        });
        listen();
        const data = await httpClient.post<Post, Omit<Post, "id">>("/posts", {
            body: { userId: 1, body: "foo", title: "foo-title" },
        });
        expect(data).toMatchObject({ id: 1, userId: 1, body: "foo", title: "foo-title" });
    });
    it("PATCH", async () => {
        httpServer.patch("/posts/:id", (req) => {
            const { title } = req.body as { title: string };
            return { body: { id: Number(req.params.id), title } };
        });
        listen();
        const data = await httpClient.patch<{ id: number; title: string }, { title: string }>("/posts/1", {
            body: { title: "foo-title" },
        });
        expect(data).toMatchObject({ id: 1, title: "foo-title" });
    });
    it("PUT", async () => {
        httpServer.put("/posts", (req) => {
            const { body, title, userId } = req.body as Omit<Post, "id">;
            return { body: { id: 1, userId, body, title } };
        });
        listen();
        const data = await httpClient.put<Post, Omit<Post, "id">>("/posts", {
            body: { userId: 1, body: "foo", title: "foo-title" },
        });
        expect(data).toMatchObject({ id: 1, userId: 1, body: "foo", title: "foo-title" });
    });
    it("DELETE", async () => {
        httpServer.get("/posts/:id", (req) => ({ body: { id: Number(req.params.id) } }));
        listen();
        const data = await httpClient.get<Post>("/posts/1");
        expect(data).toMatchObject({ id: 1 });
    });
    it("Should send default headers", async () => {
        httpServer.get("/posts", (req) => ({ body: req.headers }));
        listen();
        const data = await httpClient.get("/posts");
        expect(data).toMatchObject({ "x-api-key": "1" });
    });
});
