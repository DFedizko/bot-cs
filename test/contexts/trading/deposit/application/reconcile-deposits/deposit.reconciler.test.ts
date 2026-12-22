import type { Container } from "inversify";
import { LOG_CONTEXT } from "@/packages/external/di/packages.identifiers";
import type { LogFields } from "@/packages/application/logger";
import {
    ACTIVE_DEPOSITS_GATEWAY,
    CSG_DEPOSIT_HTTP,
    DEPOSIT_RECONCILER,
    DEPOSIT_STATUS_STRATEGY,
    DEPOSIT_STEP_BUS,
    DEPOSIT_TIMER,
    SALE_PROGRESS,
} from "@/contexts/trading/deposit/external/di/deposit.identifiers";
import { DepositReconciler } from "@/contexts/trading/deposit/application/reconcile-deposits/deposit.reconciler";
import { PublishItemSoldCommand } from "@/contexts/trading/deposit/application/publish-item-sold/publish-item-sold.command";
import { MarkSaleSentCommand } from "@/contexts/trading/deposit/application/mark-sale-sent/mark-sale-sent.command";
import { UnknownAccountError } from "@/contexts/trading/deposit/application/unknown-account.error";
import type { TimerFakeAdapter } from "../../external/scheduling/timer.fake-adapter";
import { depositTestContainer } from "../../__builders__/deposit-test-container.builder";
import { DEPOSITOR_ACCOUNT_ID } from "../../external/ws/csgoempire/csg-deposit.ws-client.fake-adapter";
import { activeDeposit, DEPOSIT_ID, DEPOSIT_VALUE } from "../../external/http/csgoempire/__mocks__/active-trades.mock";

const OTHER_ACCOUNT_ID = 1;
const OTHER_DEPOSIT_ID = 292732111;
const TRADE_OFFER_ID = "7712345678";
const WAKING_TRADE_ID = 26124023;
const LISTED = { status: 2, status_message: "Processing" } as const;
const CREDITED_FROM_DOCS = { status: 10, status_message: "Credited" } as const;
const TIMED_OUT_FROM_DOCS = { status: 9, status_message: "Timed Out" } as const;
const ACCEPTED = { status: 13, status_message: "Completed But Reversible" } as const;

let container: Container;

const stubBus = () => jest.spyOn(container.get(DEPOSIT_STEP_BUS), "dispatch").mockResolvedValue();
const stubStrategy = () => jest.spyOn(container.get(DEPOSIT_STATUS_STRATEGY), "execute").mockResolvedValue();
const timer = () => container.get(DEPOSIT_TIMER) as TimerFakeAdapter;
const reconcile = (accountId = DEPOSITOR_ACCOUNT_ID) => container.get(DEPOSIT_RECONCILER).reconcile(accountId);

describe("DepositReconciler", () => {
    beforeEach(() => {
        container = depositTestContainer();
    });

    describe("with no active deposit", () => {
        beforeEach(() => {
            container = depositTestContainer({ deposits: [] });
        });

        it("Should dispatch no step", async () => {
            const dispatchSpy = stubBus();

            await reconcile();

            expect(dispatchSpy).not.toHaveBeenCalled();
        });

        it("Should stay idle without calling CSGOEmpire again", async () => {
            const listSpy = jest.spyOn(container.get(CSG_DEPOSIT_HTTP), "getActiveTrades");
            await reconcile();

            await timer().fireAll();

            expect(listSpy).toHaveBeenCalledTimes(1);
        });
    });

    it("Should pass again after the interval while a deposit is listed", async () => {
        container = depositTestContainer({ deposits: [activeDeposit(LISTED)] });

        await reconcile();

        expect(
            timer()
                .pending()
                .map(({ delayMs }) => delayMs),
        ).toEqual([DepositReconciler.INTERVAL_MS]);
    });

    it("Should run its later passes in a log context of their own, not the one that woke it", async () => {
        container = depositTestContainer({ deposits: [activeDeposit(LISTED)] });
        stubBus();
        const context = container.get(LOG_CONTEXT);
        const gateway = container.get(ACTIVE_DEPOSITS_GATEWAY);
        const listActive = gateway.listActive.bind(gateway);
        const seen: LogFields[] = [];
        jest.spyOn(gateway, "listActive").mockImplementation(() => (seen.push(context.fields()), listActive()));
        await context.run({ tradeId: WAKING_TRADE_ID }, () => reconcile());

        await timer().fireAll();

        expect(seen[1]).toEqual({
            accountId: DEPOSITOR_ACCOUNT_ID,
            traceId: expect.any(String),
            spanId: expect.any(String),
            parentSpanId: undefined,
        });
    });

    it("Should keep a single pending pass however often it is woken", async () => {
        container = depositTestContainer({ deposits: [activeDeposit(LISTED)] });
        await reconcile();

        await reconcile();

        expect(timer().pending()).toHaveLength(1);
    });

    describe("when passes overlap", () => {
        beforeEach(() => {
            container = depositTestContainer({ deposits: [activeDeposit(LISTED)] });
        });

        it("Should keep a single pending pass", async () => {
            await Promise.all([reconcile(), reconcile()]);

            expect(timer().pending()).toHaveLength(1);
        });

        it("Should run one more pass after the one in flight instead of overlapping it", async () => {
            const listSpy = jest.spyOn(container.get(CSG_DEPOSIT_HTTP), "getActiveTrades");

            await Promise.all([reconcile(), reconcile(), reconcile()]);

            expect(listSpy).toHaveBeenCalledTimes(2);
        });
    });

    it("Should dispatch no step for a listed deposit", async () => {
        container = depositTestContainer({ deposits: [activeDeposit(LISTED)] });
        const dispatchSpy = stubBus();

        await reconcile();

        expect(dispatchSpy).not.toHaveBeenCalled();
    });

    it("Should announce a sold deposit whose offer we don't know was sent", async () => {
        const dispatchSpy = stubBus();

        await reconcile();

        expect(dispatchSpy).toHaveBeenCalledWith(new PublishItemSoldCommand(DEPOSITOR_ACCOUNT_ID, DEPOSIT_ID));
    });

    it("Should mark as sent a sold deposit whose offer was sent", async () => {
        container.get(SALE_PROGRESS).recordOfferSent(DEPOSIT_ID, TRADE_OFFER_ID);
        const dispatchSpy = stubBus();

        await reconcile();

        expect(dispatchSpy).toHaveBeenCalledWith(
            new MarkSaleSentCommand(DEPOSITOR_ACCOUNT_ID, DEPOSIT_ID, TRADE_OFFER_ID),
        );
    });

    it("Should hand a credited deposit to the status strategy", async () => {
        container = depositTestContainer({ deposits: [activeDeposit(CREDITED_FROM_DOCS)] });
        const executeSpy = stubStrategy();

        await reconcile();

        expect(executeSpy).toHaveBeenCalledWith(
            expect.objectContaining({
                accountId: DEPOSITOR_ACCOUNT_ID,
                depositId: DEPOSIT_ID,
                status: CREDITED_FROM_DOCS.status,
                coinValue: DEPOSIT_VALUE,
            }),
        );
    });

    it("Should hand a timed out deposit to the status strategy", async () => {
        container = depositTestContainer({ deposits: [activeDeposit(TIMED_OUT_FROM_DOCS)] });
        const executeSpy = stubStrategy();

        await reconcile();

        expect(executeSpy).toHaveBeenCalledWith(
            expect.objectContaining({
                status: TIMED_OUT_FROM_DOCS.status,
                statusMessage: TIMED_OUT_FROM_DOCS.status_message,
            }),
        );
    });

    it("Should keep reconciling when the status strategy fails", async () => {
        const deposits = [activeDeposit(CREDITED_FROM_DOCS), activeDeposit({ ...LISTED, id: OTHER_DEPOSIT_ID })];
        container = depositTestContainer({ deposits });
        stubStrategy().mockRejectedValueOnce(new Error("bus down"));

        await reconcile();

        expect(timer().pending()).toHaveLength(1);
    });

    it("Should stop once every deposit has ended", async () => {
        const ended = [
            activeDeposit(CREDITED_FROM_DOCS),
            activeDeposit({ ...TIMED_OUT_FROM_DOCS, id: OTHER_DEPOSIT_ID }),
        ];
        container = depositTestContainer({ deposits: ended });
        stubBus();

        await reconcile();

        expect(timer().pending()).toHaveLength(0);
    });

    it("Should stop once the buyer accepted the only deposit", async () => {
        container = depositTestContainer({ deposits: [activeDeposit(ACCEPTED)] });
        const dispatchSpy = stubBus();

        await reconcile();

        expect(timer().pending()).toHaveLength(0);
        expect(dispatchSpy).not.toHaveBeenCalled();
    });

    it("Should go on with the other deposits when a step fails", async () => {
        container = depositTestContainer({ deposits: [activeDeposit({ id: OTHER_DEPOSIT_ID }), activeDeposit()] });
        const dispatchSpy = stubBus().mockRejectedValueOnce(new Error("step failed"));

        await reconcile();

        expect(dispatchSpy).toHaveBeenLastCalledWith(new PublishItemSoldCommand(DEPOSITOR_ACCOUNT_ID, DEPOSIT_ID));
    });

    it("Should keep passing when CSGOEmpire can't list the deposits", async () => {
        container = depositTestContainer({ failure: "rate-limited" });

        await reconcile();

        expect(timer().pending()).toHaveLength(1);
    });

    it("Should refuse an account the bot doesn't sell for", async () => {
        const reconciling = reconcile(OTHER_ACCOUNT_ID);

        await expect(reconciling).rejects.toBeInstanceOf(UnknownAccountError);
    });
});
