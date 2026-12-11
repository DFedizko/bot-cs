import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { QUERY_BUS } from "@/packages/external/di/packages.identifiers";
import { UpcasterRegistry } from "@/packages/infrastructure/event-sourcing/upcaster-registry";
import type { EventUpcaster } from "@/packages/infrastructure/event-sourcing/event-upcaster";
import { TRADE_RECORD_UPCASTERS } from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { GetTradeRecordQuery } from "@/contexts/trade-records/application/get-trade-record/get-trade-record.query";
import { TradeRecordNotFoundError } from "@/contexts/trade-records/application/trade-record-not-found.error";
import { TradeRecordStatus } from "@/contexts/trade-records/domain/trade-record/trade-record-status";
import { CycleReturn } from "@/contexts/trade-records/domain/trade-metrics/cycle-return";
import { TradeRecordOpenedEvent } from "@/contexts/trade-records/domain/trade-record/events/trade-record-opened.event";
import { TradeRecordReceivedEvent } from "@/contexts/trade-records/domain/trade-record/events/trade-record-received.event";
import { TradeRecordUnlockedEvent } from "@/contexts/trade-records/domain/trade-record/events/trade-record-unlocked.event";
import { TradeRecordListedEvent } from "@/contexts/trade-records/domain/trade-record/events/trade-record-listed.event";
import { TradeRecordSoldEvent } from "@/contexts/trade-records/domain/trade-record/events/trade-record-sold.event";
import { TradeRecordReversalWindowStartedEvent } from "@/contexts/trade-records/domain/trade-record/events/trade-record-reversal-window-started.event";
import { TradeRecordCreditedEvent } from "@/contexts/trade-records/domain/trade-record/events/trade-record-credited.event";
import { BOUGHT_AT, CREDITED_AT } from "../../domain/trade-record/__builders__/trade-record-history.builder";
import { creditedTrade } from "../__builders__/trade-ledger.builder";
import { saved } from "../__builders__/saved-trade-record.builder";

const PURCHASE_ID = 1001;
const FIRST_VERSION = 1;
const CREDITED_CENTS = 1500;
const UNKNOWN_ID = "0193a0a0-0000-7000-8000-00000000dead";

const creditedRecordId = async () =>
    (await saved(container, creditedTrade({ purchaseId: PURCHASE_ID, creditedCents: CREDITED_CENTS })))
        .getId()
        .getValue();

const COIN_CENTS = "coin_cents";
const creditedInCoins: EventUpcaster = {
    eventType: TradeRecordCreditedEvent.EVENT_NAME,
    fromVersion: UpcasterRegistry.FIRST_VERSION,
    upcast: (payload) => ({ ...payload, unit: COIN_CENTS }),
};

const ask = (tradeRecordId: string) => container.get(QUERY_BUS).ask(new GetTradeRecordQuery({ tradeRecordId }));

let container: Container;

describe("GetTradeRecordQueryHandler", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should show the record with its daily and annualized returns", async () => {
        const tradeRecordId = await creditedRecordId();

        const { record } = await ask(tradeRecordId);

        expect(record).toMatchObject({
            id: tradeRecordId,
            status: TradeRecordStatus.CREDITED,
            annualizedReturnPpm: CycleReturn.ofDaily(record.dailyReturnPpm as number).toAnnualizedPartsPerMillion(),
        });
    });

    it("Should tell the record's story from its events, oldest first", async () => {
        const tradeRecordId = await creditedRecordId();

        const { timeline } = await ask(tradeRecordId);

        expect(timeline.map(({ event }) => event)).toEqual([
            TradeRecordOpenedEvent.EVENT_NAME,
            TradeRecordReceivedEvent.EVENT_NAME,
            TradeRecordUnlockedEvent.EVENT_NAME,
            TradeRecordListedEvent.EVENT_NAME,
            TradeRecordSoldEvent.EVENT_NAME,
            TradeRecordReversalWindowStartedEvent.EVENT_NAME,
            TradeRecordCreditedEvent.EVENT_NAME,
        ]);
    });

    it("Should date each step with when it happened and show the fact that recorded it", async () => {
        const tradeRecordId = await creditedRecordId();

        const { timeline } = await ask(tradeRecordId);

        expect([timeline.at(0), timeline.at(-1)]).toMatchObject([
            {
                version: FIRST_VERSION,
                at: new Date(BOUGHT_AT).toISOString(),
                factKey: `purchase:${PURCHASE_ID}:opened`,
            },
            { at: new Date(CREDITED_AT).toISOString(), details: { creditedCents: CREDITED_CENTS } },
        ]);
    });

    it("Should show each step in its current shape, upcasting older events", async () => {
        const tradeRecordId = await creditedRecordId();
        container.rebind(TRADE_RECORD_UPCASTERS).toConstantValue(new UpcasterRegistry([creditedInCoins]));

        const { timeline } = await ask(tradeRecordId);

        expect(timeline.at(-1)?.details).toEqual({ creditedCents: CREDITED_CENTS, unit: COIN_CENTS });
    });

    it("Should refuse a record that doesn't exist", async () => {
        const asking = ask(UNKNOWN_ID);

        expect(asking).rejects.toThrow(TradeRecordNotFoundError);
    });
});
