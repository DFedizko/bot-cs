import { itemDetails } from "@/contexts/shared-kernel/domain/__builders__/item-details.builder";
import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { ASYNC_EVENT_BUS, ASYNC_EVENT_LISTENER, COMMAND_BUS } from "@/packages/external/di/packages.identifiers";
import {
    TRADE_RECORD_COMMAND_QUEUE,
    TRADE_RECORD_TIMER,
    TRADE_RECORDS_PROJECTION_DAO,
} from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { TimerTimeoutAdapter } from "@/packages/external/scheduling/timer.timeout-adapter";
import { RecordPurchaseCommand } from "@/contexts/trade-records/application/record-purchase/record-purchase.command";
import { PurchaseConfirmedEvent } from "@/contexts/shared-kernel/events/purchase-confirmed.event";

const BOUGHT_DEPOSIT_ID = 900000005;

const PURCHASES = 1000;
const FIRST_PURCHASE_ID = 900000017;
const NEVER = new Promise<void>(() => {});

const purchaseConfirmed = (index: number) =>
    new PurchaseConfirmedEvent({
        accountId: 303119,
        purchaseId: FIRST_PURCHASE_ID + index,
        depositId: BOUGHT_DEPOSIT_ID,
        marketHashName: "AK-47 | Redline (Field-Tested)",
        priceCents: 1000,
        recommendedPriceCents: 1100,
        wearFloat: null,
        itemDetails: itemDetails(),
        reportedAt: null,
    });

const burst = () => Array.from({ length: PURCHASES }, (_, index) => purchaseConfirmed(index));

const subscribeListeners = () => container.get(ASYNC_EVENT_BUS).addSubscribers(container.getAll(ASYNC_EVENT_LISTENER));

let container: Container;

describe("Trade record listeners under a burst", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should hand a burst of purchases back to the publisher before recording any of them", async () => {
        container.rebind(TRADE_RECORD_TIMER).toConstantValue(new TimerTimeoutAdapter());
        const dispatchSpy = jest.spyOn(container.get(COMMAND_BUS), "dispatch").mockReturnValue(NEVER);
        subscribeListeners();

        await container.get(ASYNC_EVENT_BUS).publish(burst());

        const recorded = dispatchSpy.mock.calls.filter(([command]) => command instanceof RecordPurchaseCommand);
        expect(recorded).toEqual([]);
    });

    it("Should record every purchase of the burst once its storage answers", async () => {
        subscribeListeners();
        await container.get(ASYNC_EVENT_BUS).publish(burst());

        await container.get(TRADE_RECORD_COMMAND_QUEUE).whenIdle();

        expect(await container.get(TRADE_RECORDS_PROJECTION_DAO).readAll()).toHaveLength(PURCHASES);
    });
});
