import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { ASYNC_EVENT_BUS } from "@/packages/external/di/packages.identifiers";
import { CSG_DELIVERY_WS_CLIENT, TRADE_STATUS_CONTROLLER } from "@/contexts/delivery/external/di/delivery.identifiers";
import { PurchaseEndedEvent } from "@/contexts/shared-kernel/events/purchase-ended.event";
import { PurchaseOutcome } from "@/contexts/shared-kernel/events/purchase-outcome";
import type { TradeWithdrawal } from "@/contexts/delivery/infrastructure/http/csgoempire/types/trade-withdrawal";
import { TRADE_ID } from "@/contexts/delivery/domain/__builders__/delivery.builder";
import { fakeScheduler } from "@/contexts/delivery/__builders__/tracking.builder";
import { CsgDeliveryWsClientFakeAdapter } from "../../external/ws/csgoempire/csg-delivery.ws-client.fake-adapter";
import {
    DEPOSIT_ID,
    SUGGESTED_CENTS,
    tradeWithdrawal,
} from "../../external/http/csgoempire/__mocks__/trade-withdrawal.mock";
import { SENDING, tradeStatus } from "./__mocks__/trade-status.mock";

type StatusChange = Pick<TradeWithdrawal, "status" | "status_message">;
type OutcomeCase = StatusChange & { outcome: PurchaseOutcome };

const TRADE_STATUS = "trade_status";
const ENDED_AT = "2026-11-05 09:20:30";
const ENDED_AT_UTC = "2026-11-05T09:20:30Z";
const BOUGHT_AT = "2026-11-05 09:00:00";
const BOUGHT_AT_UTC = "2026-11-05T09:00:00Z";
const COMPLETED = { status: 6, status_message: "Completed" } as const;
const COMPLETED_REVERSIBLE = { status: 13, status_message: "Completed But Reversible" } as const;
const DISPUTED = { status: 11, status_message: "Disputed" } as const;
const OUTCOMES: OutcomeCase[] = [
    { ...COMPLETED, outcome: PurchaseOutcome.COMPLETED },
    { ...COMPLETED_REVERSIBLE, outcome: PurchaseOutcome.COMPLETED },
    { status: -1, status_message: "Error", outcome: PurchaseOutcome.CANCELLED },
    { status: 7, status_message: "Declined", outcome: PurchaseOutcome.CANCELLED },
    { status: 8, status_message: "Canceled", outcome: PurchaseOutcome.CANCELLED },
    { status: 9, status_message: "Timed Out", outcome: PurchaseOutcome.CANCELLED },
    { status: 14, status_message: "TradeReversed", outcome: PurchaseOutcome.CANCELLED },
    { status: 15, status_message: "TimedOutButReversible", outcome: PurchaseOutcome.CANCELLED },
];
const STILL_HELD: StatusChange[] = [DISPUTED, SENDING];

const receive = async (withdrawal: Partial<TradeWithdrawal>): Promise<PurchaseEndedEvent[]> => {
    const publishSpy = jest.spyOn(container.get(ASYNC_EVENT_BUS), "publish");
    await wsClient.receive(TRADE_STATUS, tradeStatus(withdrawal));
    return publishSpy.mock.calls
        .flatMap(([events]) => events)
        .filter((event): event is PurchaseEndedEvent => event instanceof PurchaseEndedEvent);
};

let container: Container;
let wsClient: CsgDeliveryWsClientFakeAdapter;

describe("TradeStatusWsController ended purchases", () => {
    beforeEach(async () => {
        container = testContainer();
        wsClient = new CsgDeliveryWsClientFakeAdapter();
        container.rebind(CSG_DELIVERY_WS_CLIENT).toConstantValue(wsClient);
        await container.getAsync(TRADE_STATUS_CONTROLLER);
    });

    it.each(OUTCOMES)("Should end a purchase $status_message as $outcome", async ({ outcome, ...status }) => {
        const events = await receive(status);

        expect(events.map(({ payload }) => payload.outcome)).toEqual([outcome]);
    });

    it("Should describe the purchase even when the bot never saw it sent", async () => {
        const [event] = await receive({ ...COMPLETED, created_at: BOUGHT_AT, updated_at: ENDED_AT });

        const { item, total_value } = tradeWithdrawal();
        expect(event.payload).toEqual({
            accountId: wsClient.accountId,
            purchaseId: TRADE_ID,
            depositId: DEPOSIT_ID,
            marketHashName: item.market_name,
            valueCents: total_value,
            recommendedCents: SUGGESTED_CENTS,
            wearFloat: item.wear ?? null,
            outcome: PurchaseOutcome.COMPLETED,
            boughtAt: Date.parse(BOUGHT_AT_UTC),
            endedAt: Date.parse(ENDED_AT_UTC),
        });
    });

    it.each(STILL_HELD)("Should not end a purchase $status_message, whose coins are still held", async (status) => {
        const events = await receive(status);

        expect(events).toEqual([]);
    });

    it("Should stop tracking a trade spelled as csgoempire really spells it", async () => {
        await wsClient.receive(TRADE_STATUS, tradeStatus());

        await wsClient.receive(TRADE_STATUS, tradeStatus(COMPLETED_REVERSIBLE));

        expect(fakeScheduler(container).activeIntervals()).toEqual([]);
    });
});
