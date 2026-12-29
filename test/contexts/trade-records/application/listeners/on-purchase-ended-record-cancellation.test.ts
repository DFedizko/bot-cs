import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { COMMAND_BUS } from "@/packages/external/di/packages.identifiers";
import {
    ON_PURCHASE_ENDED_RECORD,
    TRADE_RECORD_COMMAND_QUEUE,
} from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { RecordPurchaseCancellationCommand } from "@/contexts/trade-records/application/record-purchase-cancellation/record-purchase-cancellation.command";
import { PurchaseEndedEvent } from "@/contexts/shared-kernel/events/purchase-ended.event";
import { PurchaseOutcome } from "@/contexts/shared-kernel/events/purchase-outcome";

const BOUGHT_AT = 1_797_700_000_000;
const ENDED_AT = 1_797_703_600_000;
const ACCOUNT_AND_ITEM = {
    accountId: 1,
    purchaseId: 90000005,
    depositId: 900000007,
    marketHashName: "AWP | Asiimov (Field-Tested)",
    wearFloat: 0.2,
};
const VALUE_CENTS = 499;
const RECOMMENDED_CENTS = 540;

const ended = (outcome: PurchaseOutcome, boughtAt: number | null = BOUGHT_AT) =>
    new PurchaseEndedEvent({
        ...ACCOUNT_AND_ITEM,
        valueCents: VALUE_CENTS,
        recommendedCents: RECOMMENDED_CENTS,
        outcome,
        boughtAt,
        endedAt: ENDED_AT,
    });

const receive = async (event: PurchaseEndedEvent) => {
    const dispatchSpy = jest.spyOn(container.get(COMMAND_BUS), "dispatch").mockResolvedValue();
    await container.get(ON_PURCHASE_ENDED_RECORD).on(event);
    await container.get(TRADE_RECORD_COMMAND_QUEUE).whenIdle();
    return dispatchSpy.mock.calls.map(([command]) => command);
};

const cancellationBoughtAt = (at: number) =>
    new RecordPurchaseCancellationCommand(
        { ...ACCOUNT_AND_ITEM, purchaseCents: VALUE_CENTS, purchaseReferenceCents: RECOMMENDED_CENTS, at },
        ENDED_AT,
    );

let container: Container;

describe("OnPurchaseEndedRecordCancellation", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should record a cancelled purchase at csgoempire's times", async () => {
        const commands = await receive(ended(PurchaseOutcome.CANCELLED));

        expect(commands).toEqual([cancellationBoughtAt(BOUGHT_AT)]);
    });

    it("Should date the purchase by its end when csgoempire gives no other time", async () => {
        const commands = await receive(ended(PurchaseOutcome.CANCELLED, null));

        expect(commands).toEqual([cancellationBoughtAt(ENDED_AT)]);
    });

    it("Should record nothing for a completed purchase", async () => {
        const commands = await receive(ended(PurchaseOutcome.COMPLETED));

        expect(commands).toEqual([]);
    });
});
