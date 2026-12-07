import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { COMMAND_BUS, LOGGER } from "@/packages/external/di/packages.identifiers";
import { STEAM_OFFER_STATE } from "@/contexts/delivery/infrastructure/steam/steam-trade-offer";
import type { TradeStatus } from "@/contexts/delivery/infrastructure/http/csgoempire/types/trade-status";
import { SaleResender } from "@/contexts/delivery/application/check-sale-offer/sale-resender";
import { fakeClock } from "../../__builders__/tracking.builder";
import { steamSession } from "../__builders__/delivery-scenario.builder";
import { checkSaleOffer, depositIn, givenFollowedSale } from "./__builders__/followed-sale.builder";

const DRY_RUN_ENV = "development";
const CANCELED: TradeStatus = 8;
const [FIRST_DELAY_MS] = SaleResender.ATTEMPT_DELAYS_MS;

let container: Container;

describe("CheckSaleOfferCommandHandler in development", () => {
    beforeEach(() => {
        container = testContainer(DRY_RUN_ENV);
        jest.spyOn(container.get(LOGGER), "log").mockImplementation(() => {});
        jest.spyOn(container.get(LOGGER), "error").mockImplementation(() => {});
    });

    it("Should never cancel on Steam an offer whose trade the marketplace cancelled", async () => {
        givenFollowedSale(container, { deposits: [depositIn(CANCELED)] });
        const cancelSpy = jest.spyOn(steamSession(container), "cancelOffer");

        await checkSaleOffer(container);

        expect(cancelSpy).not.toHaveBeenCalled();
    });

    it("Should never send or confirm a re-sent offer on Steam", async () => {
        givenFollowedSale(container, { offerState: STEAM_OFFER_STATE.DECLINED });
        await container.getAsync(COMMAND_BUS);
        const session = steamSession(container);
        const spies = [jest.spyOn(session, "sendOffer"), jest.spyOn(session, "confirmOffer")];
        await checkSaleOffer(container);
        fakeClock(container).advance(FIRST_DELAY_MS);

        await checkSaleOffer(container);

        expect(spies.map((spy) => spy.mock.calls.length)).toEqual([0, 0]);
    });
});
