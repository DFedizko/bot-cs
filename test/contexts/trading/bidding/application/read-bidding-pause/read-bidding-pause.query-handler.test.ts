import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { AccountId } from "@/contexts/shared-kernel/domain/account-id";
import { ReadBiddingPauseQuery } from "@/contexts/trading/bidding/application/read-bidding-pause/read-bidding-pause.query";
import { Account } from "@/contexts/trading/bidding/domain/account/account";
import { AccountNotFoundError } from "@/contexts/trading/bidding/domain/account/errors/account-not-found.error";
import { BiddingPause } from "@/contexts/trading/bidding/domain/bidding-pause/bidding-pause";
import {
    ACCOUNT_REPOSITORY,
    BIDDING_PAUSE_REPOSITORY,
} from "@/contexts/trading/bidding/external/di/bidding.identifiers";
import { QUERY_BUS } from "@/packages/external/di/packages.identifiers";

const ACCOUNT_ID = 1;
const PAUSED_AT = 1_740_000_000_000;

const ask = () => container.get(QUERY_BUS).ask(new ReadBiddingPauseQuery(ACCOUNT_ID));

let container: Container;

describe("ReadBiddingPauseQueryHandler", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should tell the pause saved for the account", async () => {
        await container
            .get(ACCOUNT_REPOSITORY)
            .save(Account.sync({ id: ACCOUNT_ID, name: "Sample main", totalAmount: 0 }));
        await container
            .get(BIDDING_PAUSE_REPOSITORY)
            .save(new AccountId(ACCOUNT_ID), BiddingPause.startedAt(PAUSED_AT));

        const response = await ask();

        expect(response).toEqual({ paused: true, since: PAUSED_AT });
    });

    it("Should reject an account it doesn't know", async () => {
        const asking = ask();

        await expect(asking).rejects.toThrow(new AccountNotFoundError(ACCOUNT_ID));
    });
});
