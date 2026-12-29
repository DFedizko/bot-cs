import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { RECORD_CREDIT_HANDLER } from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { RecordCreditCommand } from "@/contexts/trade-records/application/record-credit/record-credit.command";
import { TradeRecordStatus } from "@/contexts/trade-records/domain/trade-record/trade-record-status";
import {
    CREDITED_AT,
    CREDITED_CENTS,
    DEPOSIT_ID,
    fact,
} from "../../domain/trade-record/__builders__/trade-record-history.builder";
import { listedRecord } from "../../domain/trade-record/__builders__/trade-record.builder";
import { projectionOf, saved } from "../__builders__/saved-trade-record.builder";

const credit = () => new RecordCreditCommand({ depositId: DEPOSIT_ID, creditedCents: CREDITED_CENTS, at: CREDITED_AT });

let container: Container;

describe("RecordCreditCommandHandler", () => {
    beforeEach(() => {
        container = testContainer();
        const record = listedRecord();
        record.sell(fact("sold"), null, null);
        record.startReversalWindow(fact("reversible"), null);
        return saved(container, record);
    });

    it("Should credit the sale with the coins the marketplace paid", async () => {
        await container.get(RECORD_CREDIT_HANDLER).handle(credit());

        const [row] = await projectionOf(container);
        expect(row).toMatchObject({ status: TradeRecordStatus.CREDITED, creditedCents: CREDITED_CENTS });
    });

    it("Should project the final profit and return computed by the domain", async () => {
        await container.get(RECORD_CREDIT_HANDLER).handle(credit());

        const [row] = await projectionOf(container);
        expect(row).toMatchObject({ profitCents: 150, returnBps: 1500 });
    });
});
