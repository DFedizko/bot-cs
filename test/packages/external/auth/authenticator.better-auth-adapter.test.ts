import type { Container } from "inversify";
import { ALLOWED_EMAIL, PUBLIC_ORIGIN } from "@/__builders__/auth-env.builder";
import { authAccounts, authSessions, authUsers, authVerifications } from "@/packages/external/auth/auth.schema";
import { DATABASE } from "@/packages/external/database/database.identifiers";
import { HTTP_SERVER } from "@/packages/external/di/packages.identifiers";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { AuthBrowser, realSignInContainer } from "./__builders__/auth-browser.builder";
import { fakeGoogle, OWNER, STRANGER, type GoogleAccount } from "./__builders__/google.fake";

const SESSION_COOKIE = "__Secure-bot-cs.session_token";
const THIRTY_DAYS_IN_SECONDS = 2_592_000;
const ONE_SECOND_IN_MS = 1000;
const LONG_AGO = new Date(0);
const UNVERIFIED: GoogleAccount = { ...OWNER, email_verified: false };
const PREVIOUS_OWNER_EMAIL = "previous-owner@example.com";
const NOT_ALLOWED = "account_not_allowed";
const CANCELLED = "access_denied";

let container: Container;
let browser: AuthBrowser;

const locationOf = (response: Response): URL => new URL(response.headers.get("location") ?? "");

const errorOf = (response: Response): string | null => locationOf(response).searchParams.get("error");

const countRows = (): number[] =>
    [authUsers, authSessions, authAccounts].map((table) => container.get(DATABASE).select().from(table).all().length);

describe("AuthenticatorBetterAuthAdapter", () => {
    beforeEach(async () => {
        fakeGoogle(OWNER);
        container = realSignInContainer();
        browser = await AuthBrowser.open(container);
    });

    afterEach(async () => {
        await container.get(HTTP_SERVER).close();
        jest.restoreAllMocks();
    });

    describe("Starting", () => {
        it("Should send the person to Google with PKCE, a state and the public callback address", async () => {
            const response = await browser.startSignIn();

            const { origin, searchParams } = new URL(((await response.json()) as { url: string }).url);

            expect({
                origin,
                redirectUri: searchParams.get("redirect_uri"),
                pkce: searchParams.get("code_challenge_method"),
                hasState: Boolean(searchParams.get("state")),
            }).toEqual({
                origin: "https://accounts.google.com",
                redirectUri: `${PUBLIC_ORIGIN}/bot-api/auth/callback/google`,
                pkce: "S256",
                hasState: true,
            });
        });

        it("Should keep nothing in the database for someone who only started", async () => {
            await browser.startSignIn();

            const verifications = container.get(DATABASE).select().from(authVerifications).all();
            expect([...countRows(), verifications.length]).toEqual([0, 0, 0, 0]);
        });

        it.each(["https://evil.example.com", "//evil.example.com", "/\\evil.example.com", "wanted-items", ""])(
            "Should refuse to return to %p",
            async (returnTo) => {
                const response = await browser.startSignIn({ returnTo });

                expect(response.status).toBe(HttpStatus.BAD_REQUEST);
            },
        );
    });

    describe("Coming back from Google", () => {
        it("Should bring the allowed account back to where it was", async () => {
            const response = await browser.signIn();

            expect([response.status, response.headers.get("location")]).toEqual([
                HttpStatus.FOUND,
                `${PUBLIC_ORIGIN}${AuthBrowser.RETURN_TO}`,
            ]);
        });

        it("Should open a session for the allowed account", async () => {
            await browser.signIn();

            const response = await browser.readSession();

            expect(response.status).toBe(HttpStatus.OK);
        });

        it("Should compare the allowed email without case", async () => {
            fakeGoogle({ ...OWNER, email: ALLOWED_EMAIL.toUpperCase() });

            await browser.signIn();

            expect((await browser.readSession()).status).toBe(HttpStatus.OK);
        });

        it("Should let the allowed account in again", async () => {
            await browser.signIn();

            const response = await browser.signIn();

            expect([errorOf(response), countRows()]).toEqual([null, [1, 2, 1]]);
        });

        it("Should keep the session in a cookie only the bot can read, for 30 days", async () => {
            const response = await browser.signIn();

            const line = response.headers.getSetCookie().find((cookie) => cookie.startsWith(SESSION_COOKIE)) ?? "";

            expect(line.split("; ").slice(1).sort()).toEqual(
                ["HttpOnly", `Max-Age=${THIRTY_DAYS_IN_SECONDS}`, "Path=/", "SameSite=Lax", "Secure"].sort(),
            );
        });

        it("Should end the session 30 days after the sign-in", async () => {
            const signedInAt = Date.now();
            await browser.signIn();

            const { expiresAt } = (await (await browser.readSession()).json()) as { expiresAt: number };

            const lifetime = (expiresAt - signedInAt) / ONE_SECOND_IN_MS;
            expect(Math.round(lifetime / 60)).toBe(THIRTY_DAYS_IN_SECONDS / 60);
        });

        it.each([
            ["another account", STRANGER],
            ["the allowed email when Google hasn't verified it", UNVERIFIED],
        ])("Should refuse %s and keep nothing about it", async (_who, account) => {
            fakeGoogle(account);

            const response = await browser.signIn();

            expect([errorOf(response), countRows(), browser.cookies.has(SESSION_COOKIE)]).toEqual([
                NOT_ALLOWED,
                [0, 0, 0],
                false,
            ]);
        });

        it("Should bring a refused person to the sign-in page, remembering where they were", async () => {
            fakeGoogle(STRANGER);

            const { origin, pathname, searchParams } = locationOf(await browser.signIn());

            expect([origin, pathname, searchParams.get("returnTo")]).toEqual([
                PUBLIC_ORIGIN,
                "/sign-in",
                AuthBrowser.RETURN_TO,
            ]);
        });

        it("Should refuse the owner's account once Google stops verifying its email", async () => {
            await browser.signIn();
            fakeGoogle(UNVERIFIED);

            const response = await browser.signIn();

            expect(errorOf(response)).toBe(NOT_ALLOWED);
        });

        it("Should open no session when the person cancels", async () => {
            const state = await browser.startedState();

            const response = await browser.comeBack({ error: CANCELLED, state });

            expect([errorOf(response), countRows()]).toEqual([CANCELLED, [0, 0, 0]]);
        });

        it.each([
            ["a wrong state", { code: "google-code", state: "forged" }],
            ["no state", { code: "google-code" }],
        ])("Should open no session with %s", async (_case, query) => {
            await browser.startSignIn();

            const response = await browser.comeBack(query as Record<string, string>);

            expect([locationOf(response).pathname, countRows()]).toEqual(["/sign-in", [0, 0, 0]]);
        });

        it("Should open no session in a browser that didn't start the sign-in", async () => {
            const state = await browser.startedState();
            browser.cookies.clear();

            await browser.comeBack({ code: "google-code", state });

            expect(countRows()).toEqual([0, 0, 0]);
        });

        it("Should open no session when Google refuses the code", async () => {
            fakeGoogle(null);

            const response = await browser.signIn();

            expect([locationOf(response).pathname, countRows()]).toEqual(["/sign-in", [0, 0, 0]]);
        });

        it("Should never store Google's tokens", async () => {
            await browser.signIn();
            await browser.signIn();

            const [account] = container.get(DATABASE).select().from(authAccounts).all();

            expect([account?.accessToken, account?.refreshToken, account?.idToken]).toEqual([null, null, null]);
        });

        it("Should delete expired sessions when someone signs in", async () => {
            await browser.signIn();
            container.get(DATABASE).update(authSessions).set({ expiresAt: LONG_AGO }).run();

            await browser.signIn();

            expect(container.get(DATABASE).select().from(authSessions).all()).toHaveLength(1);
        });
    });

    describe("On one computer", () => {
        const COOKIE_AT = {
            "http://localhost:5173": "bot-cs-5173.session_token",
            "http://localhost:8080": "bot-cs-8080.session_token",
        };

        it.each(Object.entries(COOKIE_AT))("Should give %s a session cookie of its own", async (publicUrl, name) => {
            await container.get(HTTP_SERVER).close();
            container = realSignInContainer({ publicUrl });
            browser = await AuthBrowser.open(container, publicUrl);

            await browser.signIn();

            expect([...browser.cookies.keys()]).toEqual([name]);
        });
    });

    describe("Reading the session", () => {
        it("Should refuse an expired session", async () => {
            await browser.signIn();
            container.get(DATABASE).update(authSessions).set({ expiresAt: LONG_AGO }).run();

            const response = await browser.readSession();

            expect(response.status).toBe(HttpStatus.UNAUTHORIZED);
        });

        it("Should refuse a forged cookie", async () => {
            await browser.signIn();
            const [token] = (browser.cookies.get(SESSION_COOKIE) ?? "").split(".");
            browser.cookies.set(SESSION_COOKIE, `${token}.forged-signature`);

            const response = await browser.readSession();

            expect(response.status).toBe(HttpStatus.UNAUTHORIZED);
        });

        it("Should end the sessions of an email that is no longer the allowed one", async () => {
            await browser.signIn();
            container.get(DATABASE).update(authUsers).set({ email: PREVIOUS_OWNER_EMAIL }).run();

            const response = await browser.readSession();

            expect(response.status).toBe(HttpStatus.UNAUTHORIZED);
        });
    });

    describe("Signing out", () => {
        it("Should end the session on the server", async () => {
            await browser.signIn();
            const stolen = new Map(browser.cookies);
            const signedOut = await browser.signOut();
            stolen.forEach((value, name) => browser.cookies.set(name, value));

            const response = await browser.readSession();

            expect([signedOut.status, response.status]).toEqual([HttpStatus.OK, HttpStatus.UNAUTHORIZED]);
        });

        it("Should take the session cookie out of the browser", async () => {
            await browser.signIn();

            await browser.signOut();

            expect(browser.cookies.has(SESSION_COOKIE)).toBe(false);
        });
    });
});
