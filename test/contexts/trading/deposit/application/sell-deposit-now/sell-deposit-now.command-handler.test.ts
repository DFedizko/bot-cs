import type { Container } from "inversify";
import {
    SELL_DEPOSIT_NOW_HANDLER,
    DEPOSIT_ACTIONS_GATEWAY,
} from "@/contexts/trading/deposit/external/di/deposit.identifiers";
import { SellDepositNowCommand } from "@/contexts/trading/deposit/application/sell-deposit-now/sell-deposit-now.command";
import { UnknownAccountError } from "@/contexts/trading/deposit/application/unknown-account.error";
import { depositTestContainer } from "../../__builders__/deposit-test-container.builder";
import { DEPOSITOR_ACCOUNT_ID } from "../../external/ws/csgoempire/csg-deposit.ws-client.fake-adapter";
import { activeDeposit, DEPOSIT_ID } from "../../external/http/csgoempire/__mocks__/active-trades.mock";

const OTHER_ACCOUNT_ID = 1;
const TWO_BIDS = 2;
const WITH_BIDS = activeDeposit({ metadata: { ...activeDeposit().metadata, auction_number_of_bids: TWO_BIDS } });

let container: Container;

describe("SellDepositNowCommandHandler", () => {
    beforeEach(() => {
        container = depositTestContainer({ deposits: [WITH_BIDS] });
    });

    it("Should sell the auction now", async () => {
        const sellSpy = jest.spyOn(container.get(DEPOSIT_ACTIONS_GATEWAY), "sellNow");

        await container
            .get(SELL_DEPOSIT_NOW_HANDLER)
            .handle(new SellDepositNowCommand(DEPOSITOR_ACCOUNT_ID, DEPOSIT_ID));

        expect(sellSpy).toHaveBeenCalledWith(DEPOSIT_ID);
    });

    it("Should refuse an account the bot doesn't sell for", async () => {
        const selling = container
            .get(SELL_DEPOSIT_NOW_HANDLER)
            .handle(new SellDepositNowCommand(OTHER_ACCOUNT_ID, DEPOSIT_ID));

        await expect(selling).rejects.toBeInstanceOf(UnknownAccountError);
    });
});
