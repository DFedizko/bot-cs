import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { MarketConnectionChangedEvent } from "@/contexts/shared-kernel/events/market-connection-changed.event";
import {
    ON_CONNECTION_CHANGED_RECONCILE,
    TRADE_RECONCILIATION_STARTUP,
} from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { ACCOUNT_ID } from "../../domain/trade-record/__builders__/trade-record-history.builder";

const NO_ATTEMPT = null;
const AT = Date.parse("2026-12-20T12:00:00Z");
const CONNECTED = true;
const LOST = false;

const hear = (changes: boolean[]) =>
    changes.reduce<Promise<void>>(async (previous, isConnected) => {
        await previous;
        const change = { accountId: ACCOUNT_ID, isConnected, at: AT, attempt: NO_ATTEMPT };
        await container.get(ON_CONNECTION_CHANGED_RECONCILE).on(new MarketConnectionChangedEvent(change));
    }, Promise.resolve());
const spyOnRuns = () => jest.spyOn(container.get(TRADE_RECONCILIATION_STARTUP), "runSoon").mockReturnValue();

let container: Container;

describe("OnMarketConnectionChangedReconcile", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should reconcile the account's trades when the connection comes back", async () => {
        const runSpy = spyOnRuns();

        await hear([CONNECTED, LOST, LOST, CONNECTED]);

        expect(runSpy.mock.calls).toEqual([[ACCOUNT_ID]]);
    });

    it.each<{ when: string; changes: boolean[]; runs?: number }>([
        { when: "it connects for the first time", changes: [CONNECTED] },
        { when: "the connection is lost", changes: [CONNECTED, LOST] },
        { when: "the server greets it again without a loss", changes: [LOST, CONNECTED, CONNECTED], runs: 1 },
    ])("Should not reconcile again when $when", async ({ changes, runs = 0 }) => {
        const runSpy = spyOnRuns();

        await hear(changes);

        expect(runSpy).toHaveBeenCalledTimes(runs);
    });
});
