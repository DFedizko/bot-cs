import { describe, expect, it, jest } from "bun:test";
import { HttpResponse, http } from "msw";
import { TEST_BOT_API_URL } from "@/__builders__/test-bot-api-url";
import { mswServer } from "@/__setup__/msw-server";
import { HttpClientAxiosAdapter } from "@/shared/adapters/axios/http-client.axios-adapter";
import { HttpClientAuthenticationDecorator } from "@/shared/adapters/http-client.authentication-decorator";
import type { HttpClient } from "@/shared/lib/http/http-client";

const PATH = "/anything";
const REQUESTS = [
    ["get", (client: HttpClient) => client.get(PATH)],
    ["post", (client: HttpClient) => client.post(PATH)],
    ["put", (client: HttpClient) => client.put(PATH)],
    ["patch", (client: HttpClient) => client.patch(PATH)],
    ["delete", (client: HttpClient) => client.delete(PATH)],
] as const;

const answerWith = (status: number) =>
    mswServer.use(http.all(`${TEST_BOT_API_URL}${PATH}`, () => HttpResponse.json({ ok: true }, { status })));

const createClient = () => {
    const onSignedOut = jest.fn();
    const inner = new HttpClientAxiosAdapter(TEST_BOT_API_URL);
    return { client: new HttpClientAuthenticationDecorator(inner, onSignedOut), onSignedOut };
};

describe("HttpClientAuthenticationDecorator", () => {
    it.each(REQUESTS)("Should tell when a %s is answered with 401, and still fail", async (_method, send) => {
        answerWith(401);
        const { client, onSignedOut } = createClient();

        const request = send(client);

        await expect(request).rejects.toMatchObject({ status: 401 });
        expect(onSignedOut).toHaveBeenCalledTimes(1);
    });

    it.each(REQUESTS)("Should pass on the answer of a %s", async (_method, send) => {
        answerWith(200);
        const { client, onSignedOut } = createClient();

        const answer = await send(client);

        expect(answer).toEqual({ ok: true });
        expect(onSignedOut).not.toHaveBeenCalled();
    });

    it("Should not mistake another failure for being signed out", async () => {
        answerWith(500);
        const { client, onSignedOut } = createClient();

        const request = client.get(PATH);

        await expect(request).rejects.toMatchObject({ status: 500 });
        expect(onSignedOut).not.toHaveBeenCalled();
    });
});
