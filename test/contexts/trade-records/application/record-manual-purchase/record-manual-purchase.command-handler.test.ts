import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { RECORD_MANUAL_PURCHASE_HANDLER } from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { RecordManualPurchaseCommand } from "@/contexts/trade-records/application/record-manual-purchase/record-manual-purchase.command";
import { TradeRecordOrigin } from "@/contexts/trade-records/domain/trade-record/trade-record-origin";
import { TradeRecordStatus } from "@/contexts/trade-records/domain/trade-record/trade-record-status";
import {
    ACCOUNT_ID,
    BOUGHT_AT,
    MARKET_HASH_NAME,
    PURCHASE_CENTS,
    PURCHASE_ID,
    RECOMMENDED_CENTS,
    WEAR_FLOAT,
} from "../../domain/trade-record/__builders__/trade-record-history.builder";
import { boughtRecord } from "../../domain/trade-record/__builders__/trade-record.builder";
import { projectionOf, saved } from "../__builders__/saved-trade-record.builder";

const recordManualPurchase = () =>
    new RecordManualPurchaseCommand({
        accountId: ACCOUNT_ID,
        purchaseId: PURCHASE_ID,
        marketHashName: MARKET_HASH_NAME,
        purchaseCents: PURCHASE_CENTS,
        recommendedCents: RECOMMENDED_CENTS,
        wearFloat: WEAR_FLOAT,
        at: BOUGHT_AT,
    });

let container: Container;

describe("RecordManualPurchaseCommandHandler", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should open a manual trade record that is being received", async () => {
        await container.get(RECORD_MANUAL_PURCHASE_HANDLER).handle(recordManualPurchase());

        const [row] = await projectionOf(container);
        expect(row).toMatchObject({
            origin: TradeRecordOrigin.MANUAL,
            status: TradeRecordStatus.RECEIVING,
            purchaseId: PURCHASE_ID,
            purchaseCents: PURCHASE_CENTS,
            boughtAt: BOUGHT_AT,
        });
    });

    it("Should keep the bot as the origin of a purchase the bot already recorded", async () => {
        await saved(container, boughtRecord());

        await container.get(RECORD_MANUAL_PURCHASE_HANDLER).handle(recordManualPurchase());

        const [row] = await projectionOf(container);
        expect(row).toMatchObject({ origin: TradeRecordOrigin.BOT, status: TradeRecordStatus.RECEIVING });
    });
});
