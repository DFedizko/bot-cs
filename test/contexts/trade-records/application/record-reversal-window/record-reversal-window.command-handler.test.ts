import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { RECORD_REVERSAL_WINDOW_HANDLER } from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { RecordReversalWindowCommand } from "@/contexts/trade-records/application/record-reversal-window/record-reversal-window.command";
import { TradeRecordStatus } from "@/contexts/trade-records/domain/trade-record/trade-record-status";
import {
    DEPOSIT_ID,
    fact,
    REVERSAL_WINDOW_ENDS_AT,
    REVERSIBLE_AT,
} from "../../domain/trade-record/__builders__/trade-record-history.builder";
import { listedRecord } from "../../domain/trade-record/__builders__/trade-record.builder";
import { projectionOf, saved } from "../__builders__/saved-trade-record.builder";

let container: Container;

describe("RecordReversalWindowCommandHandler", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should make the sale reversible until the end the marketplace reported", async () => {
        const record = listedRecord();
        record.sell(fact("sold"), null, null);
        await saved(container, record);

        await container.get(RECORD_REVERSAL_WINDOW_HANDLER).handle(
            new RecordReversalWindowCommand({
                depositId: DEPOSIT_ID,
                endsAt: REVERSAL_WINDOW_ENDS_AT,
                at: REVERSIBLE_AT,
            }),
        );

        const [row] = await projectionOf(container);
        expect(row).toMatchObject({
            status: TradeRecordStatus.REVERSIBLE,
            reversalWindowEndsAt: REVERSAL_WINDOW_ENDS_AT,
        });
    });
});
