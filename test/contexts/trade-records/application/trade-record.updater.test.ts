import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import {
    TRADE_RECORD_REPOSITORY,
    TRADE_RECORD_UPDATER,
} from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { TradeRecordUpdater } from "@/contexts/trade-records/application/trade-record.updater";
import { TradeRecordConflictError } from "@/contexts/trade-records/application/trade-record-conflict.error";
import type { TradeRecord } from "@/contexts/trade-records/domain/trade-record/trade-record";
import { TradeRecordStatus } from "@/contexts/trade-records/domain/trade-record/trade-record-status";
import { fact, SALE_CENTS } from "../domain/trade-record/__builders__/trade-record-history.builder";
import { listedRecord } from "../domain/trade-record/__builders__/trade-record.builder";

const CONCURRENT_NOTES = "Written by another writer meanwhile";

const savedListedRecord = async (): Promise<TradeRecord> => {
    const record = listedRecord();
    await container.get(TRADE_RECORD_REPOSITORY).save(record);
    return record;
};

const sell = (record: TradeRecord) => record.sell(fact("sold"), SALE_CENTS);

let container: Container;

describe("TradeRecordUpdater", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should load the record, let it decide and save what it decided", async () => {
        const id = (await savedListedRecord()).getId();
        const repository = container.get(TRADE_RECORD_REPOSITORY);

        await container.get(TRADE_RECORD_UPDATER).update(async () => (await repository.findById(id))!, sell);

        expect((await repository.findById(id))?.getStatus()).toBe(TradeRecordStatus.SOLD);
    });

    describe("Given another writer saves the same record first", () => {
        it("Should reload the record and apply the fact again on top of the other writer's change", async () => {
            const id = (await savedListedRecord()).getId();
            const repository = container.get(TRADE_RECORD_REPOSITORY);
            const save = repository.save.bind(repository);
            jest.spyOn(repository, "save").mockImplementationOnce(async (record) => {
                const other = (await repository.findById(id))!;
                other.writeNotes(fact("concurrent"), CONCURRENT_NOTES);
                await save(other);
                return save(record);
            });

            await container.get(TRADE_RECORD_UPDATER).update(async () => (await repository.findById(id))!, sell);

            expect((await repository.findById(id))?.toPrimitives()).toMatchObject({
                status: TradeRecordStatus.SOLD,
                notes: CONCURRENT_NOTES,
            });
        });

        it("Should give up after a named small number of conflicts", async () => {
            const id = (await savedListedRecord()).getId();
            const repository = container.get(TRADE_RECORD_REPOSITORY);
            const saveSpy = jest
                .spyOn(repository, "save")
                .mockRejectedValue(new TradeRecordConflictError(id.getValue()));

            await container
                .get(TRADE_RECORD_UPDATER)
                .update(async () => (await repository.findById(id))!, sell)
                .catch(() => undefined);

            expect(saveSpy).toHaveBeenCalledTimes(TradeRecordUpdater.MAX_ATTEMPTS);
        });
    });

    it("Should not retry a failure that is not a conflict", async () => {
        const id = (await savedListedRecord()).getId();
        const repository = container.get(TRADE_RECORD_REPOSITORY);
        const saveSpy = jest.spyOn(repository, "save").mockRejectedValue(new Error("disk full"));

        await container
            .get(TRADE_RECORD_UPDATER)
            .update(async () => (await repository.findById(id))!, sell)
            .catch(() => undefined);

        expect(saveSpy).toHaveBeenCalledTimes(1);
    });
});
