import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import {
    TRADE_RECORD_COMMAND_BUS,
    TRADE_RECORD_REPOSITORY,
} from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { RecordSaleCommand } from "@/contexts/trade-records/application/record-sale/record-sale.command";
import { TradeRecordStatus } from "@/contexts/trade-records/domain/trade-record/trade-record-status";
import { ConcurrencyConflictError } from "@/packages/error/concurrency-conflict.error";
import {
    DEPOSIT_ID,
    fact,
    SALE_CENTS,
    SOLD_AT,
} from "../domain/trade-record/__builders__/trade-record-history.builder";
import { listedRecord } from "../domain/trade-record/__builders__/trade-record.builder";

const CONCURRENT_NOTES = "Written by another writer meanwhile";
const CONFLICT_RETRIES = 3;

const sell = () =>
    new RecordSaleCommand({ depositId: DEPOSIT_ID, saleCents: SALE_CENTS, saleReferenceCents: null, at: SOLD_AT });

let container: Container;

describe("Recording a fact while another writer changes the record", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should run the command again on top of the other writer's change", async () => {
        const repository = container.get(TRADE_RECORD_REPOSITORY);
        const record = listedRecord();
        await repository.save(record);
        const save = repository.save.bind(repository);
        jest.spyOn(repository, "save").mockImplementationOnce(async (stale) => {
            const other = await repository.getByDepositId(DEPOSIT_ID);
            other.writeNotes(fact("concurrent"), CONCURRENT_NOTES);
            await save(other);
            return save(stale);
        });

        await container.get(TRADE_RECORD_COMMAND_BUS).dispatch(sell());

        expect((await repository.findById(record.getId()))?.toPrimitives()).toMatchObject({
            status: TradeRecordStatus.SOLD,
            notes: CONCURRENT_NOTES,
        });
    });

    it("Should give up after a named small number of conflicts", async () => {
        const repository = container.get(TRADE_RECORD_REPOSITORY);
        await repository.save(listedRecord());
        const saveSpy = jest.spyOn(repository, "save").mockRejectedValue(new ConcurrencyConflictError("stream", 1));

        await container
            .get(TRADE_RECORD_COMMAND_BUS)
            .dispatch(sell())
            .catch(() => undefined);

        expect(saveSpy).toHaveBeenCalledTimes(CONFLICT_RETRIES);
    });
});
