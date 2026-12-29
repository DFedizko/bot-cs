import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { RECORD_SALE_HANDLER } from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { RecordSaleCommand } from "@/contexts/trade-records/application/record-sale/record-sale.command";
import { TradeRecordStatus } from "@/contexts/trade-records/domain/trade-record/trade-record-status";
import { TradeRecordNotFoundError } from "@/contexts/trade-records/application/trade-record-not-found.error";
import {
    DEPOSIT_ID,
    LISTED_CENTS,
    SALE_REFERENCE_CENTS,
    SOLD_AT,
} from "../../domain/trade-record/__builders__/trade-record-history.builder";
import { listedRecord } from "../../domain/trade-record/__builders__/trade-record.builder";
import { projectionOf, saved } from "../__builders__/saved-trade-record.builder";

const AUCTION_PRICE_CENTS = 1260;

let container: Container;

describe("RecordSaleCommandHandler", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should sell the listed item at the price the marketplace reported", async () => {
        await saved(container, listedRecord());

        await container.get(RECORD_SALE_HANDLER).handle(
            new RecordSaleCommand({
                depositId: DEPOSIT_ID,
                saleCents: AUCTION_PRICE_CENTS,
                saleReferenceCents: SALE_REFERENCE_CENTS,
                at: SOLD_AT,
            }),
        );

        const [row] = await projectionOf(container);
        expect(row).toMatchObject({
            status: TradeRecordStatus.SOLD,
            saleCents: AUCTION_PRICE_CENTS,
            saleReferenceCents: SALE_REFERENCE_CENTS,
            soldAt: SOLD_AT,
        });
    });

    it("Should sell at the listed price when the marketplace reported none", async () => {
        await saved(container, listedRecord());

        await container.get(RECORD_SALE_HANDLER).handle(
            new RecordSaleCommand({
                depositId: DEPOSIT_ID,
                saleCents: null,
                saleReferenceCents: null,
                at: SOLD_AT,
            }),
        );

        const [row] = await projectionOf(container);
        expect(row.saleCents).toBe(LISTED_CENTS);
    });

    it("Should refuse a sale of a deposit it never recorded, to be retried later", async () => {
        const command = new RecordSaleCommand({
            depositId: DEPOSIT_ID,
            saleCents: null,
            saleReferenceCents: null,
            at: SOLD_AT,
        });

        await expect(container.get(RECORD_SALE_HANDLER).handle(command)).rejects.toThrow(TradeRecordNotFoundError);
    });
});
