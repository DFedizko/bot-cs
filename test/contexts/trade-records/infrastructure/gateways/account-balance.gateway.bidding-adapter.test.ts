import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { Account } from "@/contexts/trading/bidding/domain/account/account";
import { ACCOUNT_REPOSITORY } from "@/contexts/trading/bidding/external/di/bidding.identifiers";
import { ACCOUNT_BALANCE_GATEWAY } from "@/contexts/trade-records/external/di/trade-records-dashboard.identifiers";
import { AccountBalanceUnknownError } from "@/contexts/trade-records/application/forecast-capital/account-balance-unknown.error";

const ACCOUNT = { id: 303119, name: "Empire main", totalAmount: 250_000, reservations: { 288767047: 17_149 } };
const UNKNOWN_ACCOUNT_ID = 404;

let container: Container;

describe("AccountBalanceGatewayBiddingAdapter", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should give the account's total balance, reserved money included", async () => {
        await container.get(ACCOUNT_REPOSITORY).save(Account.sync(ACCOUNT));

        const total = await container.get(ACCOUNT_BALANCE_GATEWAY).totalOf(ACCOUNT.id);

        expect(total).toBe(ACCOUNT.totalAmount);
    });

    it("Should refuse an account whose balance bidding doesn't know", async () => {
        const total = container.get(ACCOUNT_BALANCE_GATEWAY).totalOf(UNKNOWN_ACCOUNT_ID);

        await expect(total).rejects.toThrow(AccountBalanceUnknownError);
    });
});
