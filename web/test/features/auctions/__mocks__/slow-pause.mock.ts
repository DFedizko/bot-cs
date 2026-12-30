import { botApiHttp } from "@/__mocks__/bot-api-failure.mock";
import type { MockBiddingPauses } from "@/shared/adapters/mock-bot-api/create-mock-bidding-pauses";

export function slowPauseMock(pauses: MockBiddingPauses) {
    const answer = Promise.withResolvers<void>();
    const asked: Array<boolean> = [];
    const handler = botApiHttp.patch("/accounts/{accountId}/bidding", async ({ params, request, response }) => {
        const paused = (await request.json())?.paused ?? false;
        asked.push(paused);
        await answer.promise;
        pauses.change(params.accountId, paused);
        return response(200).empty();
    });
    return { handler, asked, answer: answer.resolve };
}
