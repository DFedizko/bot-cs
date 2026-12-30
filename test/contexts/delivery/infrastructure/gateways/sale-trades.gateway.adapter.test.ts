import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { CSG_DELIVERY_HTTP, SALE_TRADES } from "@/contexts/delivery/external/di/delivery.identifiers";
import { CsgDeliveryHttpFakeAdapter } from "@/contexts/delivery/external/http/csgoempire/csg-delivery.http.fake-adapter";
import type { TradeStatus } from "@/contexts/delivery/infrastructure/http/csgoempire/types/trade-status";
import { SaleTradePhase } from "@/contexts/delivery/domain/sale-offer-follow-up/sale-trade-phase";
import { ASSET_ID, MARKET_NAME } from "../../domain/__builders__/delivery.builder";
import { BUYER_STEAM_ID, BUYER_TRADE_URL, DEPOSIT_ID } from "../../domain/__builders__/sale.builder";
import { tradeDeposit } from "../../external/http/csgoempire/__mocks__/trade-deposit.mock";
import {
    CAPTURED_DEPOSIT_ID,
    capturedCompletedDeposit,
    capturedConfirmingDeposit,
    capturedListedDeposit,
    capturedSellerClickedSend,
    capturedSendingDeposit,
    capturedSentDeposit,
} from "../../external/http/csgoempire/__mocks__/captured-deposit-cycle.mock";

const OTHER_DEPOSIT_ID = 1;
const EXPIRES_AT = "2025-02-24T21:30:00.000Z";
const LISTED_AT = Date.parse("2025-02-24T20:50:00.000Z");
const IN_PROGRESS_STATUSES: TradeStatus[] = [-1, 0, 1, 2, 4, 5, 7, 11, 14];
const PHASES_BY_STATUS: [TradeStatus, SaleTradePhase][] = [
    [6, SaleTradePhase.COMPLETED],
    [10, SaleTradePhase.COMPLETED],
    [13, SaleTradePhase.COMPLETED],
    [8, SaleTradePhase.CANCELLED],
    [9, SaleTradePhase.TIMED_OUT],
    [15, SaleTradePhase.TIMED_OUT],
];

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
            marketHashName: MARKET_NAME,
            buyerSteamId: BUYER_STEAM_ID,
            tradeUrl: BUYER_TRADE_URL,
            listedAt: LISTED_AT,
            expiresAt: EXPIRES_AT,
            phase: SaleTradePhase.AWAITING_OFFER,
        });
    });

    it.each([undefined, null, "", "not a date", "0000-00-00 00:00:00"])(
        "Should not know when the item was listed when the marketplace says %p",
        async (created_at) => {
            withDeposits({ ...tradeDeposit(), created_at } as ReturnType<typeof tradeDeposit>);

            const trade = await container.get(SALE_TRADES).findSaleTrade(DEPOSIT_ID);

            expect(trade).toMatchObject({ listedAt: undefined, phase: SaleTradePhase.AWAITING_OFFER });
        },
    );

    it("Should go by the deposit's creation, not by the item's", async () => {
        const item = { ...tradeDeposit().item, created_at: "2024-01-01 00:00:00" };
        withDeposits(tradeDeposit({ item }));

        const trade = await container.get(SALE_TRADES).findSaleTrade(DEPOSIT_ID);

        expect(trade?.listedAt).toBe(LISTED_AT);
    });

    it("Should list the sale trade of every active deposit", async () => {
        withDeposits(tradeDeposit({ id: OTHER_DEPOSIT_ID }), tradeDeposit());

        const trades = await container.get(SALE_TRADES).listSaleTrades();

        expect(trades.map((trade) => trade.depositId)).toEqual([OTHER_DEPOSIT_ID, DEPOSIT_ID]);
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

    it("Should wait for our offer only in status Sending", async () => {
        withDeposits(tradeDeposit({ status: 3 }));

        const trade = await container.get(SALE_TRADES).findSaleTrade(DEPOSIT_ID);

        expect(trade?.phase).toBe(SaleTradePhase.AWAITING_OFFER);
    });

    it("Should not wait for our offer when the deposit has no status", async () => {
        withDeposits(tradeDeposit({ status: undefined }));

        const trade = await container.get(SALE_TRADES).findSaleTrade(DEPOSIT_ID);

        expect(trade?.phase).not.toBe(SaleTradePhase.AWAITING_OFFER);
    });

    describe("Captured deposit cycle", () => {
        it("Should wait for our offer once the captured deposit is Sending to its buyer", async () => {
            withDeposits(capturedSendingDeposit());

            const trade = await container.get(SALE_TRADES).findSaleTrade(CAPTURED_DEPOSIT_ID);

            expect(trade?.phase).toBe(SaleTradePhase.AWAITING_OFFER);
        });

        it.each([
            ["listed", capturedListedDeposit],
            ["confirming", capturedConfirmingDeposit],
            ["seller clicked send", capturedSellerClickedSend],
            ["sent", capturedSentDeposit],
            ["completed but reversible", capturedCompletedDeposit],
        ])("Should not wait for our offer when the captured deposit is %s", async (_stage, deposit) => {
            withDeposits(deposit());

            const trade = await container.get(SALE_TRADES).findSaleTrade(CAPTURED_DEPOSIT_ID);

            expect(trade?.phase).not.toBe(SaleTradePhase.AWAITING_OFFER);
        });
    });

    it.each(IN_PROGRESS_STATUSES)("Should see the trade still in progress in status %p", async (status) => {
        withDeposits(tradeDeposit({ status }));

        const trade = await container.get(SALE_TRADES).findSaleTrade(DEPOSIT_ID);

        expect(trade?.phase).toBe(SaleTradePhase.IN_PROGRESS);
    });

    it.each(PHASES_BY_STATUS)("Should see the trade in status %p as %s", async (status, phase) => {
        withDeposits(tradeDeposit({ status }));

        const trade = await container.get(SALE_TRADES).findSaleTrade(DEPOSIT_ID);

        expect(trade?.phase).toBe(phase);
    });

    it("Should not wait for our offer in status Sending without the buyer's trade url", async () => {
        withDeposits(tradeDeposit({ metadata: { ...tradeDeposit().metadata, trade_url: undefined } }));

        const trade = await container.get(SALE_TRADES).findSaleTrade(DEPOSIT_ID);

        expect(trade?.phase).toBe(SaleTradePhase.IN_PROGRESS);
    });
});
