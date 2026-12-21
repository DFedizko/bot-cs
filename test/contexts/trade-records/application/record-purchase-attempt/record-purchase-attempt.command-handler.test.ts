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

const FIRST_BID_CENTS = 3647;
const COUNTER_BID_CENTS = 3684;

const recordAttempt = (bidCents: number | null = FIRST_BID_CENTS) =>
    new RecordPurchaseAttemptCommand({ accountId: ACCOUNT_ID, depositId: BOUGHT_DEPOSIT_ID, bidCents, at: BOUGHT_AT });

const bidsKept = async () =>
    (await container.get(PURCHASE_ATTEMPTS_DAO).findAll(ACCOUNT_ID, BOUGHT_DEPOSIT_ID)).map(({ bidCents }) => bidCents);

let container: Container;

describe("RecordPurchaseAttemptCommandHandler", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should remember the bid the account placed on the deposit", async () => {
        await container.get(RECORD_PURCHASE_ATTEMPT_HANDLER).handle(recordAttempt());

        expect(await bidsKept()).toEqual([FIRST_BID_CENTS]);
    });

    it("Should remember every bid the account placed on the deposit", async () => {
        const handler = container.get(RECORD_PURCHASE_ATTEMPT_HANDLER);
        await handler.handle(recordAttempt());

        await handler.handle(recordAttempt(COUNTER_BID_CENTS));

        expect(await bidsKept()).toEqual([FIRST_BID_CENTS, COUNTER_BID_CENTS]);
    });

    it("Should remember the same bid only once", async () => {
        const handler = container.get(RECORD_PURCHASE_ATTEMPT_HANDLER);
        await handler.handle(recordAttempt());

        await handler.handle(recordAttempt());

        expect(await bidsKept()).toEqual([FIRST_BID_CENTS]);
    });

    it("Should remember a withdrawal at the fixed price as no bid", async () => {
        await container.get(RECORD_PURCHASE_ATTEMPT_HANDLER).handle(recordAttempt(null));

        expect(await bidsKept()).toEqual([null]);
    });
});
