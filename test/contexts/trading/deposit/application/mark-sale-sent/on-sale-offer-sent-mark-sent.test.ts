import type { Container } from "inversify";
import { COMMAND_BUS } from "@/packages/external/di/packages.identifiers";
import { ON_SALE_OFFER_SENT } from "@/contexts/trading/deposit/external/di/deposit.identifiers";
import { MarkSaleSentCommand } from "@/contexts/trading/deposit/application/mark-sale-sent/mark-sale-sent.command";
import { SaleOfferSentEvent } from "@/contexts/shared-kernel/events/sale-offer-sent.event";
import { depositTestContainer } from "../../__builders__/deposit-test-container.builder";
import { DEPOSITOR_ACCOUNT_ID } from "../../external/ws/csgoempire/csg-deposit.ws-client.fake-adapter";
import { DEPOSIT_ID } from "../../external/http/csgoempire/__mocks__/active-trades.mock";

const TRADE_OFFER_ID = "7712345678";

let container: Container;

describe("OnSaleOfferSentMarkSent", () => {
    beforeEach(() => {
        container = depositTestContainer();
    });

    it("Should listen to the sent sale offers", () => {
        const subscribed = container.get(ON_SALE_OFFER_SENT).subscribedTo();

        expect(subscribed).toBe(SaleOfferSentEvent.EVENT_NAME);
    });

    it("Should mark the sold deposit as sent", async () => {
        const dispatchSpy = jest.spyOn(container.get(COMMAND_BUS), "dispatch").mockResolvedValue();
        const event = new SaleOfferSentEvent({
            accountId: DEPOSITOR_ACCOUNT_ID,
            depositId: DEPOSIT_ID,
            tradeOfferId: TRADE_OFFER_ID,
        });

        await container.get(ON_SALE_OFFER_SENT).on(event);

        expect(dispatchSpy).toHaveBeenCalledWith(
            new MarkSaleSentCommand(DEPOSITOR_ACCOUNT_ID, DEPOSIT_ID, TRADE_OFFER_ID),
        );
    });
});
