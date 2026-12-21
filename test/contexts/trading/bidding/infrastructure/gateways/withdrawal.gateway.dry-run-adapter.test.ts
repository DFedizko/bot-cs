import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { logged } from "@/__builders__/logged.builder";
import { BIDDING_LOG_EVENTS } from "@/contexts/trading/bidding/application/bidding.log-events";
import { CSGOEMPIRE_TRADE_HTTP, WITHDRAWAL_GATEWAY } from "@/contexts/trading/bidding/external/di/bidding.identifiers";
import { activeTrades } from "@/contexts/trading/bidding/external/http/csgoempire/__mocks__/active-trades.mock";

const ITEM_ID = 288767047;
const COIN_VALUE = 3656;
const DRY_RUN_ENV = "development";
const [ACTIVE_WITHDRAWAL] = activeTrades.data.withdrawals;

let container: Container;

describe("WithdrawalGatewayDryRunAdapter", () => {
    beforeEach(() => {
        container = testContainer(DRY_RUN_ENV);
    });

    it("Should find the withdrawals of the wrapped gateway", async () => {
        const expected = await testContainer().get(WITHDRAWAL_GATEWAY).findWithdrawal(ACTIVE_WITHDRAWAL!.item_id);

        const withdrawal = await container.get(WITHDRAWAL_GATEWAY).findWithdrawal(ACTIVE_WITHDRAWAL!.item_id);

        expect(withdrawal).toEqual(expected);
    });

    describe("withdraw", () => {
        it("Should never withdraw the item on the marketplace", async () => {
            const withdrawSpy = jest.spyOn(container.get(CSGOEMPIRE_TRADE_HTTP), "createWithdrawal");

            await container.get(WITHDRAWAL_GATEWAY).withdraw(ITEM_ID, COIN_VALUE);

            expect(withdrawSpy).not.toHaveBeenCalled();
        });

        it("Should return the withdrawal of the item at its value", async () => {
            const withdrawal = await container.get(WITHDRAWAL_GATEWAY).withdraw(ITEM_ID, COIN_VALUE);

            expect(withdrawal).toMatchObject({ itemId: ITEM_ID, value: COIN_VALUE });
        });

        it("Should log the skipped withdrawal", async () => {
            await container.get(WITHDRAWAL_GATEWAY).withdraw(ITEM_ID, COIN_VALUE);

            expect(logged(container).entriesOf(BIDDING_LOG_EVENTS.WITHDRAWAL_DRY_RUN)).toEqual([
                {
                    level: "info",
                    event: BIDDING_LOG_EVENTS.WITHDRAWAL_DRY_RUN,
                    fields: { depositId: ITEM_ID, value: COIN_VALUE },
                },
            ]);
        });
    });
});
