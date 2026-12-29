import type { HttpServer } from "@/packages/infrastructure/http/http-server";
import type { HttpErrorMapper } from "@/packages/infrastructure/http/http-error.mapper";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { HttpErrorMapperByErrorClass } from "@/packages/infrastructure/http/http-error.mapper.by-error-class";
import { LiveSourceStub } from "@/packages/infrastructure/http/__stubs__/live-source.stub";
import { listenOnAnyPort } from "./__builders__/any-port.builder";
import { HTTP_SERVERS } from "./__builders__/http-servers.builder";

const NO_STORE = "no-store";
const FAILURE = new Error("The source broke");

const turn = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 1));
const until = async (isTrue: () => boolean): Promise<void> => {
    if (isTrue()) return;
    await turn();
    return until(isTrue);
};

let server: HttpServer;
let errorMapper: HttpErrorMapper;

describe.each(HTTP_SERVERS)("Http server %s adapter: streams", (_name, createServer) => {
    const open = (stream: LiveSourceStub<string>, signal?: AbortSignal): Promise<Response> => {
        server.get("/live", () => ({ stream, headers: { "cache-control": NO_STORE } }));
        return fetch(`http://localhost:${listenOnAnyPort(server)}/live`, { signal });
    };

    beforeEach(() => {
        errorMapper = new HttpErrorMapperByErrorClass();
        server = createServer(errorMapper);
    });

    afterEach(async () => {
        await server.close();
    });

    it("Should send each chunk as soon as it exists", async () => {
        const stream = new LiveSourceStub(["first"]);

        const response = await open(stream);
        const reader = response.body!.pipeThrough(new TextDecoderStream()).getReader();
        const first = await reader.read();
        const second = reader.read();
        await turn();
        stream.push("sécond");

        expect([first.value, (await second).value]).toEqual(["first", "sécond"]);
    });

    it("Should keep the status and the headers of the answer", async () => {
        const response = await open(new LiveSourceStub(["first"]));

        expect([response.status, response.headers.get("cache-control")]).toEqual([HttpStatus.OK, NO_STORE]);
    });

    it("Should close the source when the client leaves", async () => {
        const stream = new LiveSourceStub(["first"]);
        const client = new AbortController();

        await open(stream, client.signal);
        client.abort();
        await until(() => stream.closed);

        expect(stream.closed).toBe(true);
    });

    it("Should close the source when the server closes", async () => {
        const stream = new LiveSourceStub(["first"]);

        await open(stream);
        await server.close();
        await until(() => stream.closed);

        expect(stream.closed).toBe(true);
    });

    it("Should report a source that fails and end the answer", async () => {
        const report = jest.spyOn(errorMapper, "map");

        const response = await open(new LiveSourceStub(["first"], FAILURE));
        await response.text().catch(() => undefined);

        expect(report).toHaveBeenCalledWith(FAILURE);
    });
});
