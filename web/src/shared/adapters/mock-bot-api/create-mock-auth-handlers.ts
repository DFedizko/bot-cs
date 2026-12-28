import { HttpResponse, http as anyHttp } from "msw";
import { createOpenApiHttp } from "openapi-msw";
import type { paths } from "@/shared/api/bot-api";
import type { MockSession } from "./create-mock-session";

const OPEN_PATH = "/auth/sign-in";
const UNAUTHENTICATED = { code: "UNAUTHENTICATED", message: "Sign in to use the bot" };
const MALFORMED_BODY = { code: "MALFORMED_BODY", message: "The request body is not valid JSON" };
const UNAUTHENTICATED_STATUS = 401;
const SESSION_MS = 30 * 24 * 60 * 60 * 1000;

const refusedPage = (returnTo: string) => `/sign-in?returnTo=${encodeURIComponent(returnTo)}&error=account_not_allowed`;

export function createMockAuthHandlers(baseUrl: string, session: MockSession, wait: () => Promise<void>) {
    const http = createOpenApiHttp<paths>({ baseUrl });
    const isOpen = (url: string) => new URL(url).pathname.endsWith(OPEN_PATH);

    return [
        anyHttp.all(`${baseUrl}/*`, async ({ request }) => {
            if (session.read() === "signed-in" || isOpen(request.url)) return;
            await wait();
            return HttpResponse.json(UNAUTHENTICATED, { status: UNAUTHENTICATED_STATUS });
        }),
        http.get("/auth/session", async ({ response }) => {
            await wait();
            return response(200).json({ expiresAt: Date.now() + SESSION_MS });
        }),
        http.post("/auth/sign-in", async ({ request, response }) => {
            await wait();
            const body = await request.json();
            if (!body) return response(400).json(MALFORMED_BODY);
            if (session.read() === "refused") return response(200).json({ url: refusedPage(body.returnTo) });
            session.change("signed-in");
            return response(200).json({ url: body.returnTo });
        }),
        http.post("/auth/sign-out", async ({ response }) => {
            await wait();
            session.change("signed-out");
            return response(200).empty();
        }),
    ];
}
