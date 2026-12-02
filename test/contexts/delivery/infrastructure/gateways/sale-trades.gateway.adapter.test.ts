import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { CSG_DELIVERY_HTTP, SALE_TRADES } from "@/contexts/delivery/external/di/delivery.identifiers";
import { CsgDeliveryHttpFakeAdapter } from "@/contexts/delivery/external/http/csgoempire/csg-delivery.http.fake-adapter";
import type { TradeStatus } from "@/contexts/delivery/infrastructure/http/csgoempire/types/trade-status";
import { ASSET_ID } from "../../domain/__builders__/delivery.builder";
import { BUYER_STEAM_ID, BUYER_TRADE_URL, DEPOSIT_ID } from "../../domain/__builders__/sale.builder";
import { tradeDeposit } from "../../external/http/csgoempire/__mocks__/trade-deposit.mock";

const OTHER_DEPOSIT_ID = 1;
const EXPIRES_AT = "2025-02-24T21:30:00.000Z";
const AWAITING_STATUSES: TradeStatus[] = [2, 3, 4];
const NOT_AWAITING_STATUSES: TradeStatus[] = [-1, 0, 1, 5, 6, 7, 8, 9, 10, 11, 13, 14, 15];

let container: Container;

const withDeposits = (...deposits: ReturnType<typeof tradeDeposit>[]): void => {
    container.rebind(CSG_DELIVERY_HTTP).toConstantValue(new CsgDeliveryHttpFakeAdapter([], [], deposits));
};

describe("SaleTradesGatewayAdapter", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should read the sale trade of an active deposit", async () => {
        withDeposits(tradeDeposit());

        const trade = await container.get(SALE_TRADES).findSaleTrade(DEPOSIT_ID);

        expect(trade).toEqual({
            depositId: DEPOSIT_ID,
            assetId: ASSET_ID,
            buyerSteamId: BUYER_STEAM_ID,
            tradeUrl: BUYER_TRADE_URL,
            expiresAt: EXPIRES_AT,
            awaitsOffer: true,
        });
    });

    it("Should find nothing when the deposit is not active", async () => {
        withDeposits(tradeDeposit({ id: OTHER_DEPOSIT_ID }));

        const trade = await container.get(SALE_TRADES).findSaleTrade(DEPOSIT_ID);

        expect(trade).toBeUndefined();
    });

    it("Should name no buyer when the deposit has no partner", async () => {
        withDeposits(tradeDeposit({ metadata: { ...tradeDeposit().metadata, partner: undefined } }));

        const trade = await container.get(SALE_TRADES).findSaleTrade(DEPOSIT_ID);

        expect(trade?.buyerSteamId).toBe("");
    });

    it.each(AWAITING_STATUSES)("Should wait for our offer in status %p", async (status) => {
        withDeposits(tradeDeposit({ status }));

        const trade = await container.get(SALE_TRADES).findSaleTrade(DEPOSIT_ID);

        expect(trade?.awaitsOffer).toBe(true);
    });

    it.each(NOT_AWAITING_STATUSES)("Should not wait for our offer in status %p", async (status) => {
        withDeposits(tradeDeposit({ status }));

        const trade = await container.get(SALE_TRADES).findSaleTrade(DEPOSIT_ID);

        expect(trade?.awaitsOffer).toBe(false);
    });
});
