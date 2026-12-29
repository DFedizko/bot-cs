import { WsServerBunAdapter } from "../../web-socket/server/ws-server.bun-adapter";
import type {
    Callback,
    HttpRequest,
    HttpResponse,
    HttpSearchParams,
    HttpServer,
} from "../../../infrastructure/http/http-server";
import { HttpStatus } from "../../../infrastructure/http/http-status";
import type { HttpErrorMapper } from "../../../infrastructure/http/http-error.mapper";
import { HttpErrorMapperByErrorClass } from "../../../infrastructure/http/http-error.mapper.by-error-class";
import { MalformedBodyError } from "../../../infrastructure/http/errors/malformed-body.error";
import { ServerNotListeningError } from "../../../infrastructure/http/server-not-listening.error";

const PULL_ONE_AT_A_TIME = { highWaterMark: 0 };

type BunCallback = (req: Bun.BunRequest) => Promise<Response>;

export class HttpServerBunAdapter implements HttpServer {
    private static readonly STREAM_IDLE_SECONDS = 30;
    private routes: Record<string, Partial<Record<Bun.Serve.HTTPMethod, BunCallback>>> = {};
    private server?: Bun.Server<unknown>;

    constructor(
        private readonly ws?: WsServerBunAdapter,
        private readonly errorMapper: HttpErrorMapper = new HttpErrorMapperByErrorClass(),
    ) {}

    get(path: string, callback: Callback): void {
        this.register("GET", path, callback);
    }
    post(path: string, callback: Callback): void {
        this.register("POST", path, callback);
    }
    patch(path: string, callback: Callback): void {
        this.register("PATCH", path, callback);
    }
    put(path: string, callback: Callback): void {
        this.register("PUT", path, callback);
    }
    delete(path: string, callback: Callback): void {
        this.register("DELETE", path, callback);
    }

    listen(port: number, callback?: () => void): void {
        this.server = Bun.serve({
            port,
            routes: {
                ...this.routes,
            },
            fetch: (req, server) => {
                const isWebsocket = req.headers.get("upgrade")?.toLocaleLowerCase() === "websocket";
                if (isWebsocket) {
                    if (this.ws && server.upgrade(req, { data: { headers: req.headers } })) return;
                    return new Response("Upgrade failed", { status: HttpStatus.INTERNAL_SERVER_ERROR });
                }
                return new Response("Not found", { status: HttpStatus.NOT_FOUND });
            },
            websocket: this.ws?.websocket ?? { message() {} },
        });
        this.ws?.attatch(this.server);
        callback?.();
    }

    port(): number {
        if (!this.server?.port) throw new ServerNotListeningError();
        return this.server.port;
    }

    async close(): Promise<void> {
        await this.server?.stop(true);
    }

    private register(method: Bun.Serve.HTTPMethod, path: string, callback: Callback): void {
        this.routes[path] = {
            ...this.routes[path],
            [method]: (req: Bun.BunRequest) => this.handle(req, callback),
        };
    }

    private async handle(req: Bun.BunRequest, callback: Callback): Promise<Response> {
        try {
            return this.respond(req, await callback(await this.toHttpRequest(req)));
        } catch (error) {
            return this.respond(req, this.errorMapper.map(error));
        }
    }

    private async toHttpRequest(req: Bun.BunRequest): Promise<HttpRequest> {
        return {
            params: req.params,
            searchParams: this.readSearchParams(new URL(req.url).searchParams),
            headers: Object.fromEntries(req.headers),
            cookies: Object.fromEntries(req.cookies),
            body: await this.readBody(req),
        };
    }

    private readSearchParams(searchParams: URLSearchParams): HttpSearchParams {
        const names = [...new Set(searchParams.keys())];
        return Object.fromEntries(names.map((name) => [name, this.readSearchParam(searchParams.getAll(name))]));
    }

    private readSearchParam(values: string[]): string | string[] {
        const [value = "", ...others] = values;
        return others.length === 0 ? value : values;
    }

    private respond(req: Bun.BunRequest, res: HttpResponse): Response {
        this.setCookies(req, res);
        this.clearCookies(req, res);
        const init = { status: res.status ?? HttpStatus.OK, headers: res.headers };
        if (res.stream) return new Response(this.openStream(req, res.stream), init);
        if (res.body === undefined) return new Response(null, init);
        return typeof res.body === "string" ? new Response(res.body, init) : Response.json(res.body, init);
    }

    private openStream(req: Bun.BunRequest, stream: AsyncIterable<string>): ReadableStream<Uint8Array> {
        this.server?.timeout(req, HttpServerBunAdapter.STREAM_IDLE_SECONDS);
        const chunks = stream[Symbol.asyncIterator]();
        const encoder = new TextEncoder();
        const pull = async (controller: ReadableStreamDefaultController<Uint8Array>): Promise<void> => {
            const { done, value } = await this.pullChunk(chunks);
            if (done) return controller.close();
            controller.enqueue(encoder.encode(value));
        };
        const cancel = async (): Promise<void> => void (await chunks.return?.());
        return new ReadableStream({ pull, cancel }, PULL_ONE_AT_A_TIME);
    }

    private async pullChunk(chunks: AsyncIterator<string>): Promise<IteratorResult<string>> {
        try {
            return await chunks.next();
        } catch (error) {
            this.errorMapper.map(error);
            return { done: true, value: undefined };
        }
    }

    private async readBody(req: Request): Promise<unknown> {
        if (!req.body) return undefined;
        const type = req.headers.get("content-type") ?? "";
        if (type.includes("application/json")) return this.readJson(req);
        if (type.includes("form")) return Object.fromEntries(await req.formData());
        return req.text();
    }

    private async readJson(req: Request): Promise<unknown> {
        try {
            return await req.json();
        } catch {
            throw new MalformedBodyError();
        }
    }

    private setCookies(req: Bun.BunRequest, res: HttpResponse): void {
        for (const [name, cookie] of Object.entries(res.cookies ?? {})) {
            req.cookies.set(name, cookie.value, cookie);
        }
    }

    private clearCookies(req: Bun.BunRequest, res: HttpResponse): void {
        res.clearCookies?.forEach((cookieName) => req.cookies.delete(cookieName));
    }
}
