import { CsgErrorClassifier } from "@/contexts/trading/deposit/infrastructure/gateways/csg-error.classifier";
import { CsgRefusedError } from "@/contexts/trading/deposit/application/csg-refused.error";
import { CsgUnavailableError } from "@/contexts/trading/deposit/application/csg-unavailable.error";
import { CsgRateLimitedError } from "@/contexts/trading/deposit/application/csg-rate-limited.error";
import { HttpError } from "@/packages/infrastructure/http/errors/http.error";

const ACTION = "mark deposit 1 as sent";
const REFUSALS = [400, 401, 403, 404];
const failWith = (status?: number) => () => Promise.reject(new HttpError({ status }));

describe("CsgErrorClassifier", () => {
    it.each(REFUSALS)("Should take a %i as CSGOEmpire refusing", async (status) => {
        const guarded = CsgErrorClassifier.guard(ACTION, failWith(status));

        await expect(guarded).rejects.toBeInstanceOf(CsgRefusedError);
    });

    it("Should take a 429 as CSGOEmpire rate limiting the bot", async () => {
        const guarded = CsgErrorClassifier.guard(ACTION, failWith(429));

        await expect(guarded).rejects.toBeInstanceOf(CsgRateLimitedError);
    });

    it("Should take a lost response as CSGOEmpire being unavailable", async () => {
        const guarded = CsgErrorClassifier.guard(ACTION, failWith());

        await expect(guarded).rejects.toBeInstanceOf(CsgUnavailableError);
    });

    it("Should pass the answer through when the call succeeds", async () => {
        const answer = await CsgErrorClassifier.guard(ACTION, () => Promise.resolve(ACTION));

        expect(answer).toBe(ACTION);
    });
});
