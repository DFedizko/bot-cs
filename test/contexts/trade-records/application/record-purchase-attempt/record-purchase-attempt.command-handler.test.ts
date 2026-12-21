import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import {
    PURCHASE_ATTEMPTS_DAO,
    RECORD_PURCHASE_ATTEMPT_HANDLER,
} from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { RecordPurchaseAttemptCommand } from "@/contexts/trade-records/application/record-purchase-attempt/record-purchase-attempt.command";
import {
    ACCOUNT_ID,
    BOUGHT_AT,
    BOUGHT_DEPOSIT_ID,
} from "../../domain/trade-record/__builders__/trade-record-history.builder";

const recordAttempt = () =>
    new RecordPurchaseAttemptCommand({ accountId: ACCOUNT_ID, depositId: BOUGHT_DEPOSIT_ID, at: BOUGHT_AT });

let container: Container;

describe("RecordPurchaseAttemptCommandHandler", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should remember that the account tried to buy the deposit", async () => {
        await container.get(RECORD_PURCHASE_ATTEMPT_HANDLER).handle(recordAttempt());

        expect(await container.get(PURCHASE_ATTEMPTS_DAO).holds(ACCOUNT_ID, BOUGHT_DEPOSIT_ID)).toBe(true);
    });

    it("Should accept a deposit the account bid on several times", async () => {
        const handler = container.get(RECORD_PURCHASE_ATTEMPT_HANDLER);
        await handler.handle(recordAttempt());

        await handler.handle(recordAttempt());

        expect(await container.get(PURCHASE_ATTEMPTS_DAO).holds(ACCOUNT_ID, BOUGHT_DEPOSIT_ID)).toBe(true);
    });
});
