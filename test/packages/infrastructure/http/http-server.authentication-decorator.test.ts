import { AuthenticatorFakeAdapter } from "@/packages/external/auth/authenticator.fake-adapter";
import { ClockFakeAdapter } from "@/packages/external/clock/clock.fake-adapter";
import { listenOnAnyPort } from "@/packages/external/http/__builders__/any-port.builder";
import { HttpServerBunAdapter } from "@/packages/external/http/server/http-server.bun-adapter";
import type { HttpRouteDoc } from "@/packages/infrastructure/http/docs/http-route.doc";
import { HttpServerAuthenticationDecorator } from "@/packages/infrastructure/http/http-server.authentication-decorator";
import { HttpServerRouteRecordingDecorator } from "@/packages/infrastructure/http/http-server.route-recording-decorator";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";

const PATH = "/foo";
const TRUSTED_ORIGIN = "https://bot.example.com";
const OTHER_ORIGIN = "https://evil.example.com";
const NO_ORIGIN = "null";
const NO_SESSION = null;
const METHODS = ["get", "post", "patch", "put", "delete"] as const;
const CHANGING_METHODS = ["post", "patch", "put", "delete"] as const;
const FOO_DOC: HttpRouteDoc = {
    summary: "Read a foo",
    description: "Reads a foo",
    tags: ["Foos"],
    responses: [{ status: HttpStatus.OK, description: "The foo" }],
};

type Method = (typeof METHODS)[number];

let recorder: HttpServerRouteRecordingDecorator;

const serverWith = (authenticator: AuthenticatorFakeAdapter): HttpServerAuthenticationDecorator =>
    new HttpServerAuthenticationDecorator(recorder, authenticator, [TRUSTED_ORIGIN], new ClockFakeAdapter());

const send = (method: Method, headers: Record<string, string> = {}): Promise<Response> =>
    fetch(`http://localhost:${listenOnAnyPort(recorder)}${PATH}`, { method: method.toUpperCase(), headers });

describe("HttpServerAuthenticationDecorator", () => {
    beforeEach(() => {
        recorder = new HttpServerRouteRecordingDecorator(new HttpServerBunAdapter());
    });

    afterEach(async () => {
        await recorder.close();
    });

    it.each(METHODS)("Should close a %s route by default", async (method) => {
        serverWith(new AuthenticatorFakeAdapter(NO_SESSION))[method](PATH, () => ({}));

        const response = await send(method);

        expect(response.status).toBe(HttpStatus.UNAUTHORIZED);
    });

    it("Should tell the caller to sign in", async () => {
        serverWith(new AuthenticatorFakeAdapter(NO_SESSION)).get(PATH, () => ({}));

        const response = await send("get");

        expect(await response.json()).toEqual({ code: "UNAUTHENTICATED", message: "Sign in to use the bot" });
    });

    it("Should never run a closed route without a session", async () => {
        const callback = jest.fn(() => ({}));
        serverWith(new AuthenticatorFakeAdapter(NO_SESSION)).post(PATH, callback);

        await send("post");

        expect(callback).not.toHaveBeenCalled();
    });

    it.each(METHODS)("Should answer a %s route to a signed-in user", async (method) => {
        serverWith(new AuthenticatorFakeAdapter())[method](PATH, () => ({}));

        const response = await send(method);

        expect(response.status).toBe(HttpStatus.OK);
    });

    it("Should answer a route registered as open without a session", async () => {
        serverWith(new AuthenticatorFakeAdapter(NO_SESSION)).get(PATH, () => ({}), { open: true });

        const response = await send("get");

        expect(response.status).toBe(HttpStatus.OK);
    });

    it.each(CHANGING_METHODS)("Should refuse a %s request sent by another site", async (method) => {
        serverWith(new AuthenticatorFakeAdapter())[method](PATH, () => ({}));

        const response = await send(method, { origin: OTHER_ORIGIN });

        expect(response.status).toBe(HttpStatus.FORBIDDEN);
    });

    it("Should refuse a change whose site is hidden", async () => {
        serverWith(new AuthenticatorFakeAdapter()).post(PATH, () => ({}));

        const response = await send("post", { origin: NO_ORIGIN });

        expect(response.status).toBe(HttpStatus.FORBIDDEN);
    });

    it("Should refuse another site on an open route that changes data", async () => {
        serverWith(new AuthenticatorFakeAdapter()).post(PATH, () => ({}), { open: true });

        const response = await send("post", { origin: OTHER_ORIGIN });

        expect(response.status).toBe(HttpStatus.FORBIDDEN);
    });

    it.each(CHANGING_METHODS)("Should accept a %s request sent by the app", async (method) => {
        serverWith(new AuthenticatorFakeAdapter())[method](PATH, () => ({}));

        const response = await send(method, { origin: TRUSTED_ORIGIN });

        expect(response.status).toBe(HttpStatus.OK);
    });

    it("Should document the refusals of a closed route that changes data", () => {
        serverWith(new AuthenticatorFakeAdapter()).post(PATH, () => ({}), { doc: FOO_DOC });

        const [route] = recorder.routes();

        expect(route?.doc?.responses.map(({ status }) => status)).toEqual([
            HttpStatus.OK,
            HttpStatus.UNAUTHORIZED,
            HttpStatus.FORBIDDEN,
        ]);
    });

    it("Should document only the missing session of a closed route that reads", () => {
        serverWith(new AuthenticatorFakeAdapter()).get(PATH, () => ({}), { doc: FOO_DOC });

        const [route] = recorder.routes();

        expect(route?.doc?.responses.map(({ status }) => status)).toEqual([HttpStatus.OK, HttpStatus.UNAUTHORIZED]);
    });

    it("Should leave the doc of an open route that reads as it is", () => {
        serverWith(new AuthenticatorFakeAdapter()).get(PATH, () => ({}), { doc: FOO_DOC, open: true });

        const [route] = recorder.routes();

        expect(route?.doc).toEqual(FOO_DOC);
    });
});
