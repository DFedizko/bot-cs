import { describe, expect, it } from "bun:test";
import { HttpResponse, delay, http } from "msw";
import { TEST_BOT_API_URL } from "@/__builders__/test-bot-api-url";
import { mswServer } from "@/__setup__/msw-server";
import { SessionHttpService } from "@/features/auth";
import { HttpClientAxiosAdapter } from "@/shared/adapters/axios/http-client.axios-adapter";
import { HttpError } from "@/shared/lib/http/http-error";

const SHORT_LIMIT_MS = 10;
const SESSION_URL = `${TEST_BOT_API_URL}/auth/session`;

describe("SessionHttpService", () => {
    it("Should stop waiting for a bot that never answers", async () => {
        mswServer.use(
            http.get(SESSION_URL, async () => {
                await delay("infinite");
                return HttpResponse.json({});
            }),
        );
        const service = new SessionHttpService(new HttpClientAxiosAdapter(TEST_BOT_API_URL), SHORT_LIMIT_MS);

        const checking = service.isSignedIn();

        await expect(checking).rejects.toMatchObject({ code: HttpError.NETWORK_ERROR });
    });
});
