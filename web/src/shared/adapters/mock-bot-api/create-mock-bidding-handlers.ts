import { createOpenApiHttp } from "openapi-msw";
import type { paths } from "@/shared/api/bot-api";
import type { MockBiddingPauses } from "./create-mock-bidding-pauses";

const MALFORMED_BODY = { code: "MALFORMED_BODY", message: "The request body is not valid JSON" };

export function createMockBiddingHandlers(baseUrl: string, pauses: MockBiddingPauses, wait: () => Promise<void>) {
    const http = createOpenApiHttp<paths>({ baseUrl });

    return [
        http.get("/accounts/{accountId}/bidding", async ({ params, response }) => {
            await wait();
            return response(200).json(pauses.read(params.accountId));
        }),
        http.patch("/accounts/{accountId}/bidding", async ({ params, request, response }) => {
            await wait();
            const body = await request.json();
            if (!body) return response(400).json(MALFORMED_BODY);
            pauses.change(params.accountId, body.paused);
            return response(200).empty();
        }),
    ];
}
