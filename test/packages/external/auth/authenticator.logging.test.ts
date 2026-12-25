import type { Container } from "inversify";
import { ALLOWED_EMAIL } from "@/__builders__/auth-env.builder";
import { DATABASE } from "@/packages/external/database/database.identifiers";
import { HTTP_SERVER, LOGGER } from "@/packages/external/di/packages.identifiers";
import { AUTH_LOG_EVENTS } from "@/packages/infrastructure/auth/auth.log-events";
import type { LoggerInMemory } from "@/packages/infrastructure/logger/logger.in-memory";
import { AuthBrowser, realSignInContainer } from "./__builders__/auth-browser.builder";
import { fakeGoogle, GOOGLE_ACCESS_TOKEN, GOOGLE_REFRESH_TOKEN, OWNER, STRANGER } from "./__builders__/google.fake";

let container: Container;
let browser: AuthBrowser;

const loggedEvents = () => (container.get(LOGGER) as LoggerInMemory).entries;

describe("Sign-in logging", () => {
    beforeEach(async () => {
        fakeGoogle(OWNER);
        container = realSignInContainer();
        browser = await AuthBrowser.open(container);
    });

    afterEach(async () => {
        await container.get(HTTP_SERVER).close();
        jest.restoreAllMocks();
    });

    it("Should log a sign-in and a sign-out", async () => {
        await browser.signIn();
        await browser.signOut();

        const events = loggedEvents().map(({ event }) => event);

        expect(events).toEqual([AUTH_LOG_EVENTS.SIGNED_IN, AUTH_LOG_EVENTS.SIGNED_OUT]);
    });

    it("Should log a refused account", async () => {
        fakeGoogle(STRANGER);

        await browser.signIn();

        expect(loggedEvents().map(({ event }) => event)).toEqual([AUTH_LOG_EVENTS.SIGN_IN_REFUSED]);
    });

    it("Should log a sign-in that failed", async () => {
        fakeGoogle(null);

        await browser.signIn();

        expect(loggedEvents().map(({ event }) => event)).toEqual([AUTH_LOG_EVENTS.SIGN_IN_FAILED]);
    });

    it("Should log a sign-in that returns to the sign-in page", async () => {
        const { url } = (await (await browser.startSignIn({ returnTo: "/sign-in" })).json()) as { url: string };

        await browser.comeBack({ code: "google-code", state: new URL(url).searchParams.get("state") ?? "" });

        expect(loggedEvents().map(({ event }) => event)).toEqual([AUTH_LOG_EVENTS.SIGNED_IN]);
    });

    it("Should log the kind of an unexpected error, not its details", async () => {
        container.get(DATABASE).run("DROP TABLE auth_sessions");

        const printed = jest.spyOn(console, "error");

        const response = await browser.signIn();

        const unexpected = loggedEvents().find(({ event }) => event === AUTH_LOG_EVENTS.UNEXPECTED_ERROR);
        expect(unexpected?.fields).toEqual({ error: expect.any(String) });
        expect(printed).not.toHaveBeenCalled();
        expect(response.headers.get("location")).toContain("/sign-in?error=unavailable");
    });

    it("Should never log an email, a cookie, a code or a token", async () => {
        await browser.signIn();
        const cookies = [...browser.cookies.values()];
        fakeGoogle(STRANGER);
        await browser.signIn();

        const lines = JSON.stringify(loggedEvents());

        const secrets = [ALLOWED_EMAIL, STRANGER.email, "google-code", GOOGLE_ACCESS_TOKEN, GOOGLE_REFRESH_TOKEN];
        expect([...secrets, ...cookies].filter((secret) => lines.includes(secret))).toEqual([]);
    });
});
