import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { Account } from "@/contexts/trading/bidding/domain/account/account";
import { ACCOUNT_BALANCE_LOOKUP, ACCOUNT_REPOSITORY } from "@/contexts/trading/bidding/external/di/bidding.identifiers";

const MAIN = { id: 9000003, name: "Sample main", totalAmount: 1248036, reservations: { 288767047: 17149 } };
const UNKNOWN_ACCOUNT_ID = 404;

let container: Container;

describe("AccountBalanceLookupInMemory", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should find the balance of an account saved through the repository", async () => {
        await container.get(ACCOUNT_REPOSITORY).save(Account.sync(MAIN));

        const balance = await container.get(ACCOUNT_BALANCE_LOOKUP).findByAccountId(MAIN.id);

        expect(balance).toEqual({ total: 1248036, reserved: 17149, available: 1230887 });
    });

    it("Should find nothing for an account bidding doesn't know", async () => {
        const balance = await container.get(ACCOUNT_BALANCE_LOOKUP).findByAccountId(UNKNOWN_ACCOUNT_ID);

        expect(balance).toBeUndefined();
    });

    it("Should not let a caller change the stored balance", async () => {
        await container.get(ACCOUNT_REPOSITORY).save(Account.sync(MAIN));
        const lookup = container.get(ACCOUNT_BALANCE_LOOKUP);
        const found = await lookup.findByAccountId(MAIN.id);

        Object.assign(found ?? {}, { total: 0 });

        expect((await lookup.findByAccountId(MAIN.id))?.total).toBe(MAIN.totalAmount);
    });
});
