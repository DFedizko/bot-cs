import type { Container } from "inversify";
import { logged } from "@/__builders__/logged.builder";
import { testContainer } from "@/__builders__/test-container.builder";
import { DepositCreditedEvent } from "@/contexts/shared-kernel/events/deposit-credited.event";
import { OnDepositCreditedRecord } from "@/contexts/trade-records/application/record-credit/on-deposit-credited-record";
import { RecordCreditCommand } from "@/contexts/trade-records/application/record-credit/record-credit.command";
import { TradesReconciler } from "@/contexts/trade-records/application/reconcile-trades/trades.reconciler";
import { TRADE_RECORD_LOG_EVENTS } from "@/contexts/trade-records/application/trade-record.log-events";
import { TradeRecordStatus } from "@/contexts/trade-records/domain/trade-record/trade-record-status";
import type { TradeRecord } from "@/contexts/trade-records/domain/trade-record/trade-record";
import {
    TRADE_RECORD_COMMAND_QUEUE,
    TRADE_RECORD_REPOSITORY,
} from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { CLOCK } from "@/packages/external/di/packages.identifiers";
import {
    ACCOUNT_ID,
    ASSET_ID,
    CREDITED_AT,
    CREDITED_CENTS,
    DEPOSIT_ID,
    fact,
    given,
    HISTORY,
    LATER,
    LISTED_AT,
    LISTED_CENTS,
    MARKET_HASH_NAME,
    PURCHASE_ID,
    RECORD_ID,
    REVERSAL_WINDOW_ENDS_AT,
} from "../../domain/trade-record/__builders__/trade-record-history.builder";
import {
    boughtRecord,
    reversibleRecord,
    receivedRecord,
} from "../../domain/trade-record/__builders__/trade-record.builder";

const FIRST_VERSION = 1;

const isoOf = (time: number) => new Date(time).toISOString();
const save = (record: TradeRecord) => container.get(TRADE_RECORD_REPOSITORY).save(record);
const savedFacts = () => logged(container).entriesOf(TRADE_RECORD_LOG_EVENTS.FACT_SAVED);
const factNames = () => savedFacts().map(({ fields }) => fields.fact);
const lastFact = () => savedFacts().at(-1)?.fields;
const whenRecorded = () => container.get(TRADE_RECORD_COMMAND_QUEUE).whenIdle();

let container: Container;

describe("TradeRecordEventsDaoLoggingDecorator", () => {
    beforeEach(() => {
        container = testContainer();
        jest.spyOn(container.get(CLOCK), "now").mockReturnValue(LATER);
    });

    it("Should log a purchase with its ids, when it happened and when it was recorded", async () => {
        const record = boughtRecord();

        await save(record);

        expect(savedFacts()).toEqual([
            {
                level: "info",
                event: TRADE_RECORD_LOG_EVENTS.FACT_SAVED,
                fields: expect.objectContaining({
                    accountId: ACCOUNT_ID,
                    tradeRecordId: record.getId().getValue(),
                    purchaseId: PURCHASE_ID,
                    marketHashName: MARKET_HASH_NAME,
                    fact: "opened",
                    status: TradeRecordStatus.BOUGHT,
                    version: FIRST_VERSION,
                    recordedAt: isoOf(LATER),
                }),
            },
        ]);
    });

    it("Should log every fact saved together, in order", async () => {
        const record = receivedRecord();
        await save(record);

        record.list(fact("listed", LISTED_AT), {
            depositId: DEPOSIT_ID,
            assetId: ASSET_ID,
            listedCents: LISTED_CENTS,
            listedReferenceCents: null,
        });
        await save(record);

        expect(factNames().slice(-2)).toEqual(["unlocked", "listed"]);
    });

    it("Should log the end of the window with the protection that started", async () => {
        await save(reversibleRecord());

        expect(lastFact()).toMatchObject({
            fact: "reversal_window_started",
            depositId: DEPOSIT_ID,
            reversalWindowEndsAt: isoOf(REVERSAL_WINDOW_ENDS_AT),
        });
    });

    it("Should log nothing when the fact could not be saved", async () => {
        const neverStored = given(HISTORY.reversible());
        neverStored.credit(fact("credited"), CREDITED_CENTS);

        await save(neverStored).catch(() => undefined);

        expect(savedFacts()).toEqual([]);
    });

    describe("Where a fact came from", () => {
        beforeEach(async () => {
            await save(reversibleRecord());
        });

        it("Should say a fact announced by another context came live", async () => {
            const event = new DepositCreditedEvent({
                accountId: ACCOUNT_ID,
                depositId: DEPOSIT_ID,
                coinValue: CREDITED_CENTS,
                reportedAt: CREDITED_AT,
            });

            await new OnDepositCreditedRecord(container.get(TRADE_RECORD_COMMAND_QUEUE)).on(event);
            await whenRecorded();

            expect(lastFact()).toMatchObject({
                fact: "credited",
                source: "live",
                happenedAt: isoOf(CREDITED_AT),
                creditedCents: CREDITED_CENTS,
            });
        });

        it("Should say a fact found in the history came from the reconciler", async () => {
            container.get(TRADE_RECORD_COMMAND_QUEUE).enqueue({
                eventName: TradesReconciler.FACT_SOURCE,
                command: new RecordCreditCommand({
                    depositId: DEPOSIT_ID,
                    creditedCents: CREDITED_CENTS,
                    at: CREDITED_AT,
                }),
            });
            await whenRecorded();

            expect(lastFact()).toMatchObject({ fact: "credited", source: "reconciler" });
        });

        it("Should say a fact nothing announced came from a person", async () => {
            const record = await container.get(TRADE_RECORD_REPOSITORY).getByDepositId(DEPOSIT_ID);
            record.writeNotes(fact(`record:${RECORD_ID.getValue()}:notes`), "private words");

            await save(record);

            expect(lastFact()).toMatchObject({ fact: "notes_written", source: "person" });
        });
    });
});
