import { AuthenticatorFakeAdapter } from "@/packages/external/auth/authenticator.fake-adapter";
import { ClockFakeAdapter } from "@/packages/external/clock/clock.fake-adapter";
import { listenOnAnyPort } from "@/packages/external/http/__builders__/any-port.builder";
import { HttpServerBunAdapter } from "@/packages/external/http/server/http-server.bun-adapter";
import { HttpServerAuthenticationDecorator } from "@/packages/infrastructure/http/http-server.authentication-decorator";
import { LiveSourceStub } from "./__stubs__/live-source.stub";

const PATH = "/live";
const BETWEEN_CHECKS_MS = 5_000;
const ENDED = { done: true, value: undefined } as const;

let server: HttpServerBunAdapter;
let authenticator: AuthenticatorFakeAdapter;
let clock: ClockFakeAdapter;
let source: LiveSourceStub<string>;

const openPage = async () => {
    const response = await fetch(`http://localhost:${listenOnAnyPort(server)}${PATH}`);
    const reader = response.body!.pipeThrough(new TextDecoderStream()).getReader();
    await reader.read();
    return reader;
};

const pushAfter = (elapsedMs: number, chunk: string): void => {
    clock.advance(elapsedMs);
    source.push(chunk);
};

describe("HttpServerAuthenticationDecorator: open streams", () => {
    beforeEach(() => {
        server = new HttpServerBunAdapter();
        authenticator = new AuthenticatorFakeAdapter();
        clock = new ClockFakeAdapter();
        source = new LiveSourceStub(["first"]);
        const closed = new HttpServerAuthenticationDecorator(server, authenticator, [], clock);
        closed.get(PATH, () => ({ stream: source }));
    });

    afterEach(async () => {
        await server.close();
    });

    it("Should keep sending while the session lasts", async () => {
        const page = await openPage();
        const next = page.read();

        pushAfter(BETWEEN_CHECKS_MS, "second");

        expect((await next).value).toBe("second");
    });

    it("Should end the stream, sending nothing more, soon after the session ends", async () => {
        const page = await openPage();
        const next = page.read();
        await authenticator.signOut();

        pushAfter(BETWEEN_CHECKS_MS, "private");

        expect(await next).toEqual(ENDED);
        expect(source.closed).toBe(true);
    });

    it("Should end the stream when the session can't be checked", async () => {
        const page = await openPage();
        const next = page.read();
        jest.spyOn(authenticator, "authenticate").mockRejectedValue(new Error("The database is closed"));

        pushAfter(BETWEEN_CHECKS_MS, "private");

        expect(await next).toEqual(ENDED);
        expect(source.closed).toBe(true);
    });

    it("Should not check the session again on every message", async () => {
        const page = await openPage();
        const authenticate = jest.spyOn(authenticator, "authenticate");
        const next = page.read();

        pushAfter(BETWEEN_CHECKS_MS - 1, "second");
        await next;

        expect(authenticate).not.toHaveBeenCalled();
    });

    it("Should close the source when the page leaves", async () => {
        const page = await openPage();

        await page.cancel();
        await server.close();

        expect(source.closed).toBe(true);
    });
});
