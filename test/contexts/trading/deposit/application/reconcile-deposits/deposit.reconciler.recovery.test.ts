import type { Container } from "inversify";
import { ASYNC_EVENT_BUS, LOGGER } from "@/packages/external/di/packages.identifiers";
import {
    CSG_DEPOSIT_HTTP,
    DEPOSIT_RECONCILER,
    SALE_PROGRESS,
} from "@/contexts/trading/deposit/external/di/deposit.identifiers";
import { ItemSoldEvent } from "@/contexts/shared-kernel/events/item-sold.event";
import { DepositCreditedEvent } from "@/contexts/shared-kernel/events/deposit-credited.event";
import type { IntegrationEvent } from "@/packages/building-blocks/integration-event";
import { depositTestContainer } from "../../__builders__/deposit-test-container.builder";
import { DEPOSITOR_ACCOUNT_ID } from "../../external/ws/csgoempire/csg-deposit.ws-client.fake-adapter";
import { activeDeposit, DEPOSIT_ID } from "../../external/http/csgoempire/__mocks__/active-trades.mock";

const TRADE_OFFER_ID = "7712345678";
const SENT = { status: 5, status_message: "Sent" } as const;
const CREDITED_FROM_DOCS = { status: 10, status_message: "Credited" } as const;
const SENDING = activeDeposit();

let container: Container;

const publishSpyOf = () => jest.spyOn(container.get(ASYNC_EVENT_BUS), "publish").mockResolvedValue();
const reconcile = () => container.get(DEPOSIT_RECONCILER).reconcile(DEPOSITOR_ACCOUNT_ID);
const restartWith = (deposit = SENDING) => {
    container = depositTestContainer({ deposits: [deposit] });
    jest.spyOn(container.get(LOGGER), "log").mockImplementation(() => {});
};
const publishedNames = (spy: ReturnType<typeof publishSpyOf>) =>
    spy.mock.calls.flatMap(([events]) => (events as IntegrationEvent<object>[]).map(({ name }) => name));

describe("DepositReconciler recovery", () => {
    beforeEach(() => restartWith());

    describe("when the bot missed the sale's WebSocket event", () => {
        it("Should announce the sold item from what CSGOEmpire lists", async () => {
            const publishSpy = publishSpyOf();

            await reconcile();

            expect(publishedNames(publishSpy)).toEqual([ItemSoldEvent.EVENT_NAME]);
        });

        it("Should announce the credit from what CSGOEmpire lists", async () => {
            restartWith(activeDeposit(CREDITED_FROM_DOCS));
            const publishSpy = publishSpyOf();

            await reconcile();

            expect(publishedNames(publishSpy)).toEqual([DepositCreditedEvent.EVENT_NAME]);
        });
    });

    describe("when the bot crashed", () => {
        it("Should announce the sale again after crashing before the offer was sent", async () => {
            const publishSpy = publishSpyOf();

            await reconcile();

            expect(publishSpy).toHaveBeenCalledTimes(1);
        });

        it("Should mark as sent after crashing between the sent offer and the marking", async () => {
            container.get(SALE_PROGRESS).recordOfferSent(DEPOSIT_ID, TRADE_OFFER_ID);
            const markSpy = jest.spyOn(container.get(CSG_DEPOSIT_HTTP), "markAsSent");

            await reconcile();

            expect(markSpy).toHaveBeenCalledWith({ deposit_id: DEPOSIT_ID });
        });

        it("Should do nothing more after crashing once the deposit was marked as sent", async () => {
            restartWith(activeDeposit(SENT));
            const publishSpy = publishSpyOf();
            const markSpy = jest.spyOn(container.get(CSG_DEPOSIT_HTTP), "markAsSent");

            await reconcile();

            expect(publishSpy).not.toHaveBeenCalled();
            expect(markSpy).not.toHaveBeenCalled();
        });
    });

    describe("when passes repeat", () => {
        it("Should announce a sold item once over several passes", async () => {
            const publishSpy = publishSpyOf();
            await reconcile();

            await reconcile();

            expect(publishSpy).toHaveBeenCalledTimes(1);
        });

        it("Should mark a deposit as sent once over several passes", async () => {
            container.get(SALE_PROGRESS).recordOfferSent(DEPOSIT_ID, TRADE_OFFER_ID);
            const markSpy = jest.spyOn(container.get(CSG_DEPOSIT_HTTP), "markAsSent");
            await reconcile();

            await reconcile();

            expect(markSpy).toHaveBeenCalledTimes(1);
        });

        it("Should announce a credit once over several passes", async () => {
            restartWith(activeDeposit(CREDITED_FROM_DOCS));
            const publishSpy = publishSpyOf();
            await reconcile();

            await reconcile();

            expect(publishSpy).toHaveBeenCalledTimes(1);
        });
    });
});
