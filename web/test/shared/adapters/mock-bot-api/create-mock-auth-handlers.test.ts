import { describe, expect, it } from "bun:test";
import { TEST_BOT_API_URL } from "@/__builders__/test-bot-api-url";
import { mockBotApiMock } from "@/__mocks__/mock-bot-api.mock";
import { mswServer } from "@/__setup__/msw-server";
import { createMockSession } from "@/shared/adapters/mock-bot-api/create-mock-session";
import type { MockSignIn } from "@/shared/adapters/mock-bot-api/create-mock-session";

const RETURN_TO = "/accounts/6528461/trades";

const useSession = (signIn?: MockSignIn) => {
    const session = createMockSession(signIn);
    mswServer.use(...mockBotApiMock({ session }));
    return session;
};

const statusOf = async (path: string) => (await fetch(`${TEST_BOT_API_URL}${path}`)).status;

const startSignIn = async () => {
    const body = JSON.stringify({ returnTo: RETURN_TO });
    const response = await fetch(`${TEST_BOT_API_URL}/auth/sign-in`, { method: "POST", body });
    return (await response.json()) as { url: string };
};

describe("createMockAuthHandlers", () => {
    it.each(["/auth/session", "/accounts", "/trade-records"])("Should close %s to who is signed out", async (path) => {
        useSession("signed-out");

        const status = await statusOf(path);

        expect(status).toBe(401);
    });

    it.each(["/auth/session", "/accounts"])("Should open %s to who is signed in", async (path) => {
        useSession();

        const status = await statusOf(path);

        expect(status).toBe(200);
    });

    it("Should sign in and come back to the page", async () => {
        const session = useSession("signed-out");

        const { url } = await startSignIn();

        expect(url).toBe(RETURN_TO);
        expect(session.read()).toBe("signed-in");
    });

    it("Should refuse an account that isn't allowed", async () => {
        const session = useSession("refused");

        const { url } = await startSignIn();

        expect(url).toContain("error=account_not_allowed");
        expect(session.read()).toBe("refused");
    });

    it("Should end the session when signing out", async () => {
        const session = useSession();

        await fetch(`${TEST_BOT_API_URL}/auth/sign-out`, { method: "POST" });

        expect(session.read()).toBe("signed-out");
    });
});
