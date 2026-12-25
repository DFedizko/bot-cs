import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { logged } from "@/__builders__/logged.builder";
import { DELIVERY_LOG_EVENTS } from "@/contexts/delivery/application/delivery.log-events";
import {
    CSG_DELIVERY_HTTP,
    CSG_TRADES,
    STEAM_SESSIONS,
    STEAM_TRADE_OFFERS,
} from "@/contexts/delivery/external/di/delivery.identifiers";
import { STEAM_OFFER_STATE } from "@/contexts/delivery/infrastructure/steam/steam-trade-offer";
import { SteamSessionsFakeAdapter } from "../../external/steam/steam-sessions.fake-adapter";
import { steamTradeOffer } from "../../external/steam/__mocks__/steam-trade-offer.mock";
import { ACCOUNT_ID, TRADE_ID, TRADE_OFFER_ID } from "../../domain/__builders__/delivery.builder";
import { OFFER_ID } from "../../domain/__builders__/received-offer.builder";

const DRY_RUN_ENV = "development";

let container: Container;

describe("Delivery dry-run gateways", () => {
    beforeEach(() => {
        container = testContainer(DRY_RUN_ENV);
    });

    it("Should still list the real received offers", async () => {
        const offers = await container.get(STEAM_TRADE_OFFERS).listReceivedActive(ACCOUNT_ID, TRADE_ID);

        expect(offers).toHaveLength(1);
    });

    it("Should still list the offers really accepted on steam", async () => {
        container
            .rebind(STEAM_SESSIONS)
            .toConstantValue(new SteamSessionsFakeAdapter([steamTradeOffer({ state: STEAM_OFFER_STATE.ACCEPTED })]));

        const offers = await container.get(STEAM_TRADE_OFFERS).listAcceptedSince(ACCOUNT_ID, 0);

        expect(offers).toHaveLength(1);
    });

    it("Should know no outcome, as it never accepts on steam", async () => {
        const outcome = await container.get(STEAM_TRADE_OFFERS).findOutcome(ACCOUNT_ID, OFFER_ID, TRADE_ID);

        expect(outcome).toBeUndefined();
    });

    it.each(["accept", "cancel", "confirm"] as const)("Should never %s an offer on steam", async (action) => {
        const session = container.get(STEAM_SESSIONS).sessionFor({
            accountName: "buyer",
            password: "",
            sharedSecret: "",
            identitySecret: "",
        });
        const spies = [
            jest.spyOn(session, "acceptOffer"),
            jest.spyOn(session, "cancelOffer"),
            jest.spyOn(session, "confirmOffer"),
        ];

        await container.get(STEAM_TRADE_OFFERS)[action](ACCOUNT_ID, OFFER_ID, TRADE_ID);

        spies.forEach((spy) => expect(spy).not.toHaveBeenCalled());
    });

    it("Should log the offer it would accept", async () => {
        await container.get(STEAM_TRADE_OFFERS).accept(ACCOUNT_ID, OFFER_ID, TRADE_ID);

        expect(logged(container).entriesOf(DELIVERY_LOG_EVENTS.DRY_RUN)).toEqual([
            {
                level: "info",
                event: DELIVERY_LOG_EVENTS.DRY_RUN,
                fields: { action: "accept_offer", accountId: ACCOUNT_ID, tradeOfferId: OFFER_ID },
            },
        ]);
    });

    it.each(["markAsReceived", "dispute"] as const)("Should never %s on csgoempire", async (action) => {
        const http = container.get(CSG_DELIVERY_HTTP);
        const spies = [jest.spyOn(http, "markAsReceived"), jest.spyOn(http, "disputeTrade")];

        await container.get(CSG_TRADES)[action](TRADE_OFFER_ID);

        spies.forEach((spy) => expect(spy).not.toHaveBeenCalled());
    });

    it("Should still read the real trade status", async () => {
        const status = await container.get(CSG_TRADES).getTradeStatus(TRADE_ID);

        expect(status.status).toBe("Sent");
    });
});
