import type { Container } from "inversify";
import { logged } from "@/__builders__/logged.builder";
import { DEPOSIT_LOG_EVENTS } from "@/contexts/trading/deposit/application/deposit.log-events";
import {
    DEPOSIT_RECONCILER,
    DEPOSIT_STEP_BUS,
    DEPOSIT_TIMER,
} from "@/contexts/trading/deposit/external/di/deposit.identifiers";
import type { TimerFakeAdapter } from "../../external/scheduling/timer.fake-adapter";
import { depositTestContainer } from "../../__builders__/deposit-test-container.builder";
import { DEPOSITOR_ACCOUNT_ID } from "../../external/ws/csgoempire/csg-deposit.ws-client.fake-adapter";
import { activeDeposit, DEPOSIT_ID } from "../../external/http/csgoempire/__mocks__/active-trades.mock";

const LISTED = { status: 2, status_message: "Processing" } as const;
const SOLD = { status: 3, status_message: "Sending" } as const;

const withDeposit = (status: typeof LISTED | typeof SOLD) => {
    container = depositTestContainer({ deposits: [activeDeposit(status)] });
    jest.spyOn(container.get(DEPOSIT_STEP_BUS), "dispatch").mockResolvedValue();
};
const reconcile = () => container.get(DEPOSIT_RECONCILER).reconcile(DEPOSITOR_ACCOUNT_ID);
const changes = () => logged(container).entriesOf(DEPOSIT_LOG_EVENTS.STATUS_CHANGED);

let container: Container;

describe("DepositReconciler status log", () => {
    it("Should log a status no live message brought, with its item and when CSGOEmpire reported it", async () => {
        withDeposit(LISTED);

        await reconcile();

        expect(changes()).toEqual([
            expect.objectContaining({
                fields: expect.objectContaining({
                    depositId: DEPOSIT_ID,
                    marketHashName: activeDeposit().item.market_name,
                    status: LISTED.status,
                    statusMessage: LISTED.status_message,
                    reportedAt: new Date(`${activeDeposit().updated_at.replace(" ", "T")}Z`).toISOString(),
                    source: "reconciler",
                }),
            }),
        ]);
    });

    it("Should log a sold deposit too, whose step is its delivery", async () => {
        withDeposit(SOLD);

        await reconcile();

        expect(changes().map(({ fields }) => fields.status)).toEqual([SOLD.status]);
    });

    it("Should not repeat the same status pass after pass", async () => {
        withDeposit(LISTED);
        await reconcile();

        await (container.get(DEPOSIT_TIMER) as TimerFakeAdapter).fireAll();

        expect(changes()).toHaveLength(1);
    });
});
