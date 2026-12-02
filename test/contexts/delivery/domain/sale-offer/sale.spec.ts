import { Sale } from "@/contexts/delivery/domain/sale-offer/sale";
import { InvalidTradeUrlError } from "@/contexts/delivery/domain/sale-offer/errors/invalid-trade-url.error";
import { UnsupportedSaleItemError } from "@/contexts/delivery/domain/sale-offer/errors/unsupported-sale-item.error";
import { InvalidSaleDeadlineError } from "@/contexts/delivery/domain/sale-offer/errors/invalid-sale-deadline.error";
import { InvalidSteamIdError } from "@/contexts/delivery/domain/delivery/errors/invalid-steam-id.error";
import { CS_APP_ID } from "@/contexts/shared-kernel/domain/cs-app-id";
import { ASSET_ID } from "../__builders__/delivery.builder";
import {
    BUYER_STEAM_ID,
    BUYER_TRADE_URL,
    DEADLINE,
    DEPOSIT_ID,
    sale,
    STRANGER_STEAM_ID,
    STRANGER_TRADE_URL,
} from "../__builders__/sale.builder";

const OTHER_APP_ID = 440;
const CS_CONTEXT_ID = "2";
const OTHER_ASSET_ID = "99999999999";
const AFTER_DEADLINE_MS = Date.parse(DEADLINE) + 1;
const BEFORE_MARGIN_MS = Date.parse(DEADLINE) - 3_600_000;

describe("Sale", () => {
    it("Should refuse an item that is not a CS2 item", () => {
        const create = () => sale({ appId: OTHER_APP_ID });

        expect(create).toThrow(UnsupportedSaleItemError);
    });

    it("Should refuse a buyer without a Steam id 64", () => {
        const create = () => sale({ buyerSteamId: "123" });

        expect(create).toThrow(InvalidSteamIdError);
    });

    it("Should refuse an invalid trade url", () => {
        const create = () => sale({ tradeUrl: "https://evil.io" });

        expect(create).toThrow(InvalidTradeUrlError);
    });

    it("Should refuse a deadline that is not a date", () => {
        const create = () => sale({ deadline: "soon" });

        expect(create).toThrow(InvalidSaleDeadlineError);
    });

    it("Should give the sold item with CS2's app and context ids", () => {
        const item = sale().getItem();

        expect(item).toEqual({ assetId: ASSET_ID, appId: CS_APP_ID, contextId: CS_CONTEXT_ID });
    });

    it("Should give its deposit id", () => {
        expect(sale().getDepositId()).toBe(DEPOSIT_ID);
    });

    describe("Trade url", () => {
        it("Should belong to the buyer when its partner is the buyer", () => {
            expect(sale().isTradeUrlOfBuyer()).toBe(true);
        });

        it("Should not belong to the buyer when its partner is someone else", () => {
            expect(sale({ tradeUrl: STRANGER_TRADE_URL }).isTradeUrlOfBuyer()).toBe(false);
        });
    });

    describe("Time left to send", () => {
        const lastMomentMs = Date.parse(DEADLINE) - Sale.SEND_MARGIN_MS;

        it("Should leave time to send well before the deadline", () => {
            expect(sale().isTooLateToSend(BEFORE_MARGIN_MS)).toBe(false);
        });

        it("Should leave time to send just before the margin", () => {
            expect(sale().isTooLateToSend(lastMomentMs - 1)).toBe(false);
        });

        it("Should be too late once only the margin is left, so the offer can still be marked as sent", () => {
            expect(sale().isTooLateToSend(lastMomentMs)).toBe(true);
        });

        it("Should be too late after the deadline", () => {
            expect(sale().isTooLateToSend(AFTER_DEADLINE_MS)).toBe(true);
        });
    });

    describe("Marketplace deadline", () => {
        const EARLIER = "2025-02-24T21:20:00.000Z";
        const LATER = "2025-02-24T21:40:00.000Z";

        it("Should keep the earlier deadline the marketplace gives", () => {
            expect(
                sale()
                    .withDeadline(EARLIER)
                    .isTooLateToSend(Date.parse(EARLIER) - Sale.SEND_MARGIN_MS),
            ).toBe(true);
        });

        it("Should keep its own deadline when the marketplace gives a later one", () => {
            expect(
                sale()
                    .withDeadline(LATER)
                    .isTooLateToSend(Date.parse(DEADLINE) - Sale.SEND_MARGIN_MS),
            ).toBe(true);
        });

        it("Should refuse a marketplace deadline that is not a date", () => {
            const tighten = () => sale().withDeadline("later");

            expect(tighten).toThrow(InvalidSaleDeadlineError);
        });
    });

    describe("Confirmed by the marketplace", () => {
        const trade = { assetId: ASSET_ID, buyerSteamId: BUYER_STEAM_ID, tradeUrl: BUYER_TRADE_URL };

        it("Should be confirmed by a trade with the same asset, buyer and trade url", () => {
            expect(sale().isConfirmedBy(trade)).toBe(true);
        });

        it("Should not be confirmed by a trade for another asset", () => {
            expect(sale().isConfirmedBy({ ...trade, assetId: OTHER_ASSET_ID })).toBe(false);
        });

        it("Should not be confirmed by a trade for another buyer", () => {
            expect(sale().isConfirmedBy({ ...trade, buyerSteamId: STRANGER_STEAM_ID })).toBe(false);
        });

        it("Should not be confirmed by a trade with another trade url", () => {
            expect(sale().isConfirmedBy({ ...trade, tradeUrl: STRANGER_TRADE_URL })).toBe(false);
        });
    });
});
