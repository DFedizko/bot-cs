import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { Account } from "@/contexts/trading/bidding/domain/account/account";
import { ACCOUNT_REPOSITORY } from "@/contexts/trading/bidding/external/di/bidding.identifiers";
import { ACCOUNT_BALANCE_GATEWAY } from "@/contexts/trade-records/external/di/trade-records-dashboard.identifiers";
import { AccountBalanceUnknownError } from "@/contexts/trade-records/application/forecast-capital/account-balance-unknown.error";

const RESERVED_CENTS = 17_149;
const ACCOUNT = { id: 303119, name: "Sample main", totalAmount: 250_000, reservations: { 288767047: RESERVED_CENTS } };
const UNKNOWN_ACCOUNT_ID = 404;

let container: Container;

describe("AccountBalanceGatewayBiddingAdapter", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should give the free balance, without the money reserved for bids and pending withdrawals", async () => {
        await container.get(ACCOUNT_REPOSITORY).save(Account.sync(ACCOUNT));

        const free = await container.get(ACCOUNT_BALANCE_GATEWAY).freeBalanceOf(ACCOUNT.id);

        expect(free).toBe(ACCOUNT.totalAmount - RESERVED_CENTS);
    });

    it("Should refuse an account whose balance bidding doesn't know", async () => {
        const free = container.get(ACCOUNT_BALANCE_GATEWAY).freeBalanceOf(UNKNOWN_ACCOUNT_ID);

        await expect(free).rejects.toThrow(AccountBalanceUnknownError);
    });
});
