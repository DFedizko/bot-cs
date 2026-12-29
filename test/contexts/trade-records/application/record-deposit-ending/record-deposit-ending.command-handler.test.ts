import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { RECORD_DEPOSIT_ENDING_HANDLER } from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { RecordDepositEndingCommand } from "@/contexts/trade-records/application/record-deposit-ending/record-deposit-ending.command";
import { TradeRecordStatus } from "@/contexts/trade-records/domain/trade-record/trade-record-status";
import { DepositEnding } from "@/contexts/shared-kernel/events/deposit-ending";
import { DEPOSIT_ID, fact, LATER } from "../../domain/trade-record/__builders__/trade-record-history.builder";
import { listedRecord } from "../../domain/trade-record/__builders__/trade-record.builder";
import { projectionOf, saved } from "../__builders__/saved-trade-record.builder";

let container: Container;

describe("RecordDepositEndingCommandHandler", () => {
    beforeEach(() => {
        container = testContainer();
        const record = listedRecord();
        record.sell(fact("sold"), null, null);
        return saved(container, record);
    });

    it.each([
        [DepositEnding.CANCELLED, TradeRecordStatus.TRADABLE],
        [DepositEnding.TIMED_OUT, TradeRecordStatus.TRADABLE],
        [DepositEnding.DISPUTED, TradeRecordStatus.DISPUTED],
        [DepositEnding.REVERSED, TradeRecordStatus.REVERSED],
    ])("Should turn a deposit that ended %s into a %s trade", async (ending, status) => {
        await container
            .get(RECORD_DEPOSIT_ENDING_HANDLER)
            .handle(new RecordDepositEndingCommand({ depositId: DEPOSIT_ID, ending, at: LATER }));

        const [row] = await projectionOf(container);
        expect(row.status).toBe(status);
    });
});
