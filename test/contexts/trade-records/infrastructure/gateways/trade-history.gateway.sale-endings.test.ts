import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { DepositEnding } from "@/contexts/shared-kernel/events/deposit-ending";
import { TRADE_HISTORY_GATEWAY } from "@/contexts/trade-records/external/di/trade-records.identifiers";
import type { Trade } from "@/contexts/trade-records/infrastructure/http/csgoempire/get-trade";
import { withHistory } from "../../application/reconcile-trades/__builders__/reconciled-records.builder";
import { MP7_DEPOSIT_ID, mp7Deposit } from "../../external/http/csgoempire/__mocks__/trades.mock";

const UPDATED = "2026-10-24 08:00:00";
const UPDATED_AT = Date.parse("2026-10-24T08:00:00Z");
const SENT = 5;
const REVERSIBLE = 13;
const CANCELED = 8;

const saleOf = (overrides: Partial<Trade>) => {
    withHistory(container, { deposits: [mp7Deposit({ updated_at: UPDATED, ...overrides })] });
    return container.get(TRADE_HISTORY_GATEWAY).findSale(MP7_DEPOSIT_ID);
};
const verified = (isAccepted?: boolean) => {
    const { metadata } = mp7Deposit();
    return { ...metadata, verified_as_accepted_by_automation: isAccepted };
};

let container: Container;

describe("TradeHistoryGatewayCsgAdapter sale endings", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it.each([
        [CANCELED, DepositEnding.CANCELLED],
        [9, DepositEnding.TIMED_OUT],
        [11, DepositEnding.DISPUTED],
        [14, DepositEnding.REVERSED],
    ])("Should read that a deposit with status %i ended, when CSGOEmpire updated it", async (status, ending) => {
        const sale = await saleOf({ status });

        expect(sale?.ending).toEqual({ as: ending, at: UPDATED_AT });
    });

    it.each([2, 3, 4, SENT, REVERSIBLE])("Should read no ending for an open deposit, status %i", async (status) => {
        const sale = await saleOf({ status });

        expect(sale?.ending).toBeNull();
    });

    it.each([
        { what: "completed without the buyer's acceptance", status: REVERSIBLE, isAccepted: false, unaccepted: true },
        { what: "completed without saying it", status: REVERSIBLE, isAccepted: undefined, unaccepted: true },
        { what: "completed with the acceptance", status: REVERSIBLE, isAccepted: true, unaccepted: false },
        { what: "still waiting for the buyer", status: SENT, isAccepted: false, unaccepted: false },
    ])("Should tell whether the buyer accepted a sale $what", async ({ status, isAccepted, unaccepted }) => {
        const sale = await saleOf({ status, metadata: verified(isAccepted) });

        expect(sale?.unaccepted).toBe(unaccepted);
    });

    it.each([false, undefined])("Should read no handover for a cancelled sale verified as %p", async (isVerified) => {
        const sale = await saleOf({ status: CANCELED, metadata: verified(isVerified) });

        expect(sale?.reversibleAt).toBeNull();
    });
});
