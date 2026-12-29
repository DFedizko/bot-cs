import type { Container } from "inversify";
import { ACTIVE_DEPOSITS_GATEWAY } from "@/contexts/trading/deposit/external/di/deposit.identifiers";
import { CsgUnavailableError } from "@/contexts/trading/deposit/application/csg-unavailable.error";
import { depositTestContainer } from "../../__builders__/deposit-test-container.builder";
import {
    activeDeposit,
    BUYER_STEAM_ID,
    BUYER_TRADE_URL,
    DEPOSIT_ASSET_ID,
    DEPOSIT_EXPIRES_AT,
    DEPOSIT_ID,
    DEPOSIT_ITEM_ID,
    DEPOSIT_MARKET_NAME,
    DEPOSIT_RECOMMENDED_CENTS,
    DEPOSIT_TRADE_OFFER_ID,
    DEPOSIT_UPDATED_AT_MS,
    DEPOSIT_VALUE,
} from "../../external/http/csgoempire/__mocks__/active-trades.mock";

const MS_IN_SECOND = 1000;
const CS_APP_ID = 730;

const COINS_NOT_CENTS = 2.81;
const UNREADABLE_TIME = "not a time";

let container: Container;

describe("ActiveDepositsGatewayCsgAdapter", () => {
    it("Should map each CSGOEmpire deposit to what the use cases need", async () => {
        container = depositTestContainer();

        const deposits = await container.get(ACTIVE_DEPOSITS_GATEWAY).listActive();

        expect(deposits).toEqual([
            {
                depositId: DEPOSIT_ID,
                itemId: DEPOSIT_ITEM_ID,
                assetId: String(DEPOSIT_ASSET_ID),
                appId: CS_APP_ID,
                marketHashName: DEPOSIT_MARKET_NAME,
                coinValue: DEPOSIT_VALUE,
                recommendedCents: DEPOSIT_RECOMMENDED_CENTS,
                status: 3,
                statusMessage: "Sending",
                tradeOfferId: DEPOSIT_TRADE_OFFER_ID,
                deadline: DEPOSIT_EXPIRES_AT * MS_IN_SECOND,
                tradeUrl: BUYER_TRADE_URL,
                buyerSteamId: BUYER_STEAM_ID,
                reportedAt: DEPOSIT_UPDATED_AT_MS,
            },
        ]);
    });

    it("Should take CS2 as the app of an item CSGOEmpire sends no app id for", async () => {
        const template = activeDeposit();
        const itemWithoutApp = { ...template.item, app_id: undefined };
        container = depositTestContainer({ deposits: [{ ...template, item: itemWithoutApp }] });

        const [deposit] = await container.get(ACTIVE_DEPOSITS_GATEWAY).listActive();

        expect(deposit?.appId).toBe(CS_APP_ID);
    });

    it("Should leave unknown a recommended price it can't read, and still list the deposit", async () => {
        container = depositTestContainer({ deposits: [activeDeposit({ suggested_price: COINS_NOT_CENTS })] });

        const [deposit] = await container.get(ACTIVE_DEPOSITS_GATEWAY).listActive();

        expect(deposit).toMatchObject({ depositId: DEPOSIT_ID, recommendedCents: null });
    });

    it("Should report no time for an update time it can't read", async () => {
        container = depositTestContainer({ deposits: [activeDeposit({ updated_at: UNREADABLE_TIME })] });

        const [deposit] = await container.get(ACTIVE_DEPOSITS_GATEWAY).listActive();

        expect(deposit?.reportedAt).toBeUndefined();
    });

    it("Should list a deposit no buyer has bought yet, without buyer, offer or deadline", async () => {
        const listed = { ...activeDeposit(), status: 2, status_message: undefined, tradeoffer_id: undefined } as const;
        container = depositTestContainer({ deposits: [{ ...listed, metadata: { auction_number_of_bids: 0 } }] });

        const [deposit] = await container.get(ACTIVE_DEPOSITS_GATEWAY).listActive();

        expect(deposit).toMatchObject({
            status: 2,
            statusMessage: undefined,
            tradeOfferId: undefined,
            deadline: undefined,
            tradeUrl: undefined,
            buyerSteamId: undefined,
        });
    });

    it("Should report CSGOEmpire as unavailable when it rate limits", async () => {
        container = depositTestContainer({ failure: "rate-limited" });

        const listing = container.get(ACTIVE_DEPOSITS_GATEWAY).listActive();

        await expect(listing).rejects.toBeInstanceOf(CsgUnavailableError);
    });
});
