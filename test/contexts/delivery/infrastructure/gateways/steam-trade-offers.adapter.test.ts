import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { STEAM_SESSIONS, STEAM_TRADE_OFFERS } from "@/contexts/delivery/external/di/delivery.identifiers";
import { STEAM_OFFER_STATE } from "@/contexts/delivery/infrastructure/steam/steam-trade-offer";
import { SteamTradeError } from "@/contexts/delivery/infrastructure/steam/errors/steam-trade.error";
import { SteamCredentialsNotFoundError } from "@/contexts/delivery/external/credentials/errors/steam-credentials-not-found.error";
import { SteamSessionsFakeAdapter } from "../../external/steam/steam-sessions.fake-adapter";
import { steamTradeBan } from "../../external/steam/network/__mocks__/steam-errors.mock";
import {
    scamOfferAskingOurItems,
    steamCaseItem,
    steamTradeOffer,
} from "../../external/steam/__mocks__/steam-trade-offer.mock";
import {
    ACCOUNT_ID,
    ASSET_ID,
    CASE_NAME,
    MARKET_NAME,
    SELLER_STEAM_ID,
    TRADE_ID,
} from "../../domain/__builders__/delivery.builder";
import { OFFER_ID } from "../../domain/__builders__/received-offer.builder";

const UNKNOWN_ACCOUNT_ID = 1;
const HOLD_ENDS_AT = Date.parse("2026-12-28T00:00:00.000Z");
const TIMED_OUT = "ETIMEDOUT";

let container: Container;

describe("SteamTradeOffersAdapter", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should list the account's received offers as DTOs", async () => {
        const offers = await container.get(STEAM_TRADE_OFFERS).listReceivedActive(ACCOUNT_ID, TRADE_ID);

        expect(offers).toEqual([
            {
                id: OFFER_ID,
                partnerSteamId: SELLER_STEAM_ID,
                isActive: true,
                isGlitched: false,
                isOnHold: false,
                itemsToGive: [],
                itemsToReceive: [{ assetId: ASSET_ID, appId: 730, marketHashName: MARKET_NAME, isCommodity: false }],
            },
        ]);
    });

    it("Should tell an item steam marks as a commodity", async () => {
        container
            .rebind(STEAM_SESSIONS)
            .toConstantValue(new SteamSessionsFakeAdapter([steamTradeOffer({ itemsToReceive: [steamCaseItem()] })]));

        const [offer] = await container.get(STEAM_TRADE_OFFERS).listReceivedActive(ACCOUNT_ID, TRADE_ID);

        expect(offer.itemsToReceive).toEqual([
            { assetId: ASSET_ID, appId: 730, marketHashName: CASE_NAME, isCommodity: true },
        ]);
    });

    it("Should tell an offer steam holds in escrow", async () => {
        container
            .rebind(STEAM_SESSIONS)
            .toConstantValue(new SteamSessionsFakeAdapter([steamTradeOffer({ escrowEndsAt: HOLD_ENDS_AT })]));

        const [offer] = await container.get(STEAM_TRADE_OFFERS).listReceivedActive(ACCOUNT_ID, TRADE_ID);

        expect(offer.isOnHold).toBe(true);
    });

    it("Should tell an offer steam already put in escrow", async () => {
        const session = container
            .get(STEAM_SESSIONS)
            .sessionFor({ accountName: "buyer", password: "", sharedSecret: "", identitySecret: "" });
        jest.spyOn(session, "getReceivedActiveOffers").mockResolvedValue([
            steamTradeOffer({ state: STEAM_OFFER_STATE.IN_ESCROW }),
        ]);

        const [offer] = await container.get(STEAM_TRADE_OFFERS).listReceivedActive(ACCOUNT_ID, TRADE_ID);

        expect(offer.isOnHold).toBe(true);
    });

    it("Should log in with the credentials of the account", async () => {
        const sessionSpy = jest.spyOn(container.get(STEAM_SESSIONS), "sessionFor");

        await container.get(STEAM_TRADE_OFFERS).listReceivedActive(ACCOUNT_ID, TRADE_ID);

        expect(sessionSpy).toHaveBeenCalledWith(expect.objectContaining({ accountName: "buyer" }));
    });

    it("Should refuse an account without steam credentials", async () => {
        const offers = container.get(STEAM_TRADE_OFFERS).listReceivedActive(UNKNOWN_ACCOUNT_ID, TRADE_ID);

        await expect(offers).rejects.toThrow(SteamCredentialsNotFoundError);
    });

    it("Should list only the received offers accepted since a time", async () => {
        const offers = [
            steamTradeOffer({ state: STEAM_OFFER_STATE.ACCEPTED, updatedAt: HOLD_ENDS_AT }),
            steamTradeOffer({ id: "1", state: STEAM_OFFER_STATE.ACCEPTED, updatedAt: HOLD_ENDS_AT - 1 }),
            steamTradeOffer({ id: "2", state: STEAM_OFFER_STATE.DECLINED, updatedAt: HOLD_ENDS_AT }),
            steamTradeOffer({ id: "3", updatedAt: HOLD_ENDS_AT }),
        ];
        container.rebind(STEAM_SESSIONS).toConstantValue(new SteamSessionsFakeAdapter(offers));

        const accepted = await container.get(STEAM_TRADE_OFFERS).listAcceptedSince(ACCOUNT_ID, HOLD_ENDS_AT);

        expect(accepted.map((offer) => offer.id)).toEqual([OFFER_ID]);
    });

    it.each([
        { state: STEAM_OFFER_STATE.ACCEPTED, outcome: "accepted" },
        { state: STEAM_OFFER_STATE.IN_ESCROW, outcome: "on_hold" },
        { state: STEAM_OFFER_STATE.ACTIVE, outcome: undefined },
        { state: STEAM_OFFER_STATE.CANCELED, outcome: undefined },
    ])("Should find $outcome as the outcome of an offer in state $state", async ({ state, outcome }) => {
        container.rebind(STEAM_SESSIONS).toConstantValue(new SteamSessionsFakeAdapter([steamTradeOffer({ state })]));

        const found = await container.get(STEAM_TRADE_OFFERS).findOutcome(ACCOUNT_ID, OFFER_ID, TRADE_ID);

        expect(found).toBe(outcome);
    });

    it("Should accept an offer", async () => {
        const outcome = await container.get(STEAM_TRADE_OFFERS).accept(ACCOUNT_ID, OFFER_ID, TRADE_ID);

        expect(outcome).toBe("accepted");
    });

    it("Should say when the accepted offer needs a mobile confirmation", async () => {
        container
            .rebind(STEAM_SESSIONS)
            .toConstantValue(new SteamSessionsFakeAdapter(undefined, { confirmationRequired: true }));

        const outcome = await container.get(STEAM_TRADE_OFFERS).accept(ACCOUNT_ID, OFFER_ID, TRADE_ID);

        expect(outcome).toBe("needs_confirmation");
    });

    it("Should say when the accepted offer went on hold", async () => {
        container
            .rebind(STEAM_SESSIONS)
            .toConstantValue(new SteamSessionsFakeAdapter(undefined, { holdOnAccept: true }));

        const outcome = await container.get(STEAM_TRADE_OFFERS).accept(ACCOUNT_ID, OFFER_ID, TRADE_ID);

        expect(outcome).toBe("on_hold");
    });

    it("Should report an accept that timed out after steam accepted it", async () => {
        container
            .rebind(STEAM_SESSIONS)
            .toConstantValue(new SteamSessionsFakeAdapter(undefined, { acceptTimesOut: true }));

        const outcome = await container.get(STEAM_TRADE_OFFERS).accept(ACCOUNT_ID, OFFER_ID, TRADE_ID);

        expect(outcome).toBe("accepted");
    });

    it("Should fail an accept that steam did not carry out", async () => {
        const session = container
            .get(STEAM_SESSIONS)
            .sessionFor({ accountName: "buyer", password: "", sharedSecret: "", identitySecret: "" });
        jest.spyOn(session, "acceptOffer").mockRejectedValue(new SteamTradeError(TIMED_OUT));

        const outcome = container.get(STEAM_TRADE_OFFERS).accept(ACCOUNT_ID, OFFER_ID, TRADE_ID);

        await expect(outcome).rejects.toThrow(TIMED_OUT);
    });

    it("Should say when steam refuses the accept because the seller is banned", async () => {
        const session = container
            .get(STEAM_SESSIONS)
            .sessionFor({ accountName: "buyer", password: "", sharedSecret: "", identitySecret: "" });
        jest.spyOn(session, "acceptOffer").mockRejectedValue(steamTradeBan());

        const outcome = await container.get(STEAM_TRADE_OFFERS).accept(ACCOUNT_ID, OFFER_ID, TRADE_ID);

        expect(outcome).toBe("seller_banned");
    });

    it("Should confirm a pending offer", async () => {
        container
            .rebind(STEAM_SESSIONS)
            .toConstantValue(new SteamSessionsFakeAdapter(undefined, { confirmationRequired: true }));
        const gateway = container.get(STEAM_TRADE_OFFERS);
        await gateway.accept(ACCOUNT_ID, OFFER_ID, TRADE_ID);

        await gateway.confirm(ACCOUNT_ID, OFFER_ID);

        expect(await gateway.listReceivedActive(ACCOUNT_ID, TRADE_ID)).toEqual([]);
    });

    it("Should cancel an offer", async () => {
        const scam = scamOfferAskingOurItems();
        container.rebind(STEAM_SESSIONS).toConstantValue(new SteamSessionsFakeAdapter([scam]));
        const gateway = container.get(STEAM_TRADE_OFFERS);

        await gateway.cancel(ACCOUNT_ID, scam.id);

        expect(await gateway.listReceivedActive(ACCOUNT_ID, TRADE_ID)).toEqual([]);
    });
});
