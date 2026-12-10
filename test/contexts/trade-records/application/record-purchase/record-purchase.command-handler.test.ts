import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import {
    RECORD_PURCHASE_HANDLER,
    TRADE_RECORD_EVENTS_DAO,
} from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { RecordPurchaseCommand } from "@/contexts/trade-records/application/record-purchase/record-purchase.command";
import { TradeRecordStatus } from "@/contexts/trade-records/domain/trade-record/trade-record-status";
import { TradeRecordOrigin } from "@/contexts/trade-records/domain/trade-record/trade-record-origin";
import {
    ACCOUNT_ID,
    BOUGHT_AT,
    MARKET_HASH_NAME,
    PURCHASE_CENTS,
    PURCHASE_ID,
    RECOMMENDED_CENTS,
    WEAR_FLOAT,
} from "../../domain/trade-record/__builders__/trade-record-history.builder";
import { projectionOf } from "../__builders__/saved-trade-record.builder";

const recordPurchase = () =>
    new RecordPurchaseCommand({
        accountId: ACCOUNT_ID,
        purchaseId: PURCHASE_ID,
        marketHashName: MARKET_HASH_NAME,
        purchaseCents: PURCHASE_CENTS,
        recommendedCents: RECOMMENDED_CENTS,
        wearFloat: WEAR_FLOAT,
        at: BOUGHT_AT,
    });

let container: Container;

describe("RecordPurchaseCommandHandler", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should open a trade record of the bot's purchase, on its way to us", async () => {
        await container.get(RECORD_PURCHASE_HANDLER).handle(recordPurchase());

        const [row] = await projectionOf(container);
        expect(row).toMatchObject({
            status: TradeRecordStatus.RECEIVING,
            origin: TradeRecordOrigin.BOT,
            purchaseId: PURCHASE_ID,
            purchaseCents: PURCHASE_CENTS,
            purchaseRecommendedCents: RECOMMENDED_CENTS,
            wearFloat: WEAR_FLOAT,
            boughtAt: BOUGHT_AT,
        });
    });

    it("Should record nothing when the same purchase is confirmed again", async () => {
        const handler = container.get(RECORD_PURCHASE_HANDLER);
        await handler.handle(recordPurchase());

        await handler.handle(recordPurchase());

        expect(await container.get(TRADE_RECORD_EVENTS_DAO).readAll()).toHaveLength(2);
    });
});
