import type { Container } from "inversify";
import { COMMAND_BUS, LOGGER } from "@/packages/external/di/packages.identifiers";
import {
    CSG_DEPOSIT_WS_CLIENT,
    DEPOSIT_RECONCILER,
    DEPOSITS_WS_CONTROLLER,
} from "@/contexts/trading/deposit/external/di/deposit.identifiers";
import { AnnounceDepositCreditCommand } from "@/contexts/trading/deposit/application/announce-deposit-credit/announce-deposit-credit.command";
import { AlertDepositOutcomeCommand } from "@/contexts/trading/deposit/application/alert-deposit-outcome/alert-deposit-outcome.command";
import { depositTestContainer } from "../../__builders__/deposit-test-container.builder";
import {
    CsgDepositWsClientFakeAdapter,
    DEPOSITOR_ACCOUNT_ID,
} from "../../external/ws/csgoempire/csg-deposit.ws-client.fake-adapter";
import { DEPOSIT_ID, DEPOSIT_VALUE } from "../../external/http/csgoempire/__mocks__/active-trades.mock";
import {
    acceptedUpdate,
    sellerClickedSendUpdate,
    sendingUpdate,
    statusUpdate,
    tradeStatusEvent,
    withdrawalUpdate,
} from "../../external/ws/csgoempire/__mocks__/deposit-trade-status.mock";
import {
    depositFailed,
    FAILED_ERROR_KEY,
    FAILED_ITEM_ID,
} from "../../external/ws/csgoempire/__mocks__/deposit-failed.mock";

const TRADE_STATUS = "trade_status";
const DEPOSIT_FAILED = "deposit_failed";
const ALERT_PREFIX = "[DEPOSIT ALERT]";
const CREDITED = 10;
const DISPUTED = 11;

let container: Container;

const wsClient = () => container.get(CSG_DEPOSIT_WS_CLIENT) as CsgDepositWsClientFakeAdapter;
const stubReconciler = () => jest.spyOn(container.get(DEPOSIT_RECONCILER), "reconcile").mockResolvedValue();
const stubBus = () => jest.spyOn(container.get(COMMAND_BUS), "dispatch").mockResolvedValue();
const receive = async (event: string, payload: unknown) => {
    container.get(DEPOSITS_WS_CONTROLLER);
    await wsClient().receive(event, payload);
};

describe("DepositsWsController", () => {
    beforeEach(() => {
        container = depositTestContainer();
        jest.spyOn(container.get(LOGGER), "log").mockImplementation(() => {});
        jest.spyOn(container.get(LOGGER), "error").mockImplementation(() => {});
    });

    describe("on a deposit trade status", () => {
        it("Should wake the reconciler of the account", async () => {
            const reconcileSpy = stubReconciler();

            await receive(TRADE_STATUS, tradeStatusEvent(sendingUpdate()));

            expect(reconcileSpy).toHaveBeenCalledWith(DEPOSITOR_ACCOUNT_ID);
        });

        it("Should wake it once for several updates", async () => {
            const reconcileSpy = stubReconciler();

            await receive(TRADE_STATUS, tradeStatusEvent(sendingUpdate(), sellerClickedSendUpdate()));

            expect(reconcileSpy).toHaveBeenCalledTimes(1);
        });

        it("Should wake it on an update without status", async () => {
            const reconcileSpy = stubReconciler();

            await receive(TRADE_STATUS, tradeStatusEvent(sellerClickedSendUpdate()));

            expect(reconcileSpy).toHaveBeenCalledTimes(1);
        });

        it("Should announce a credited deposit with its value", async () => {
            stubReconciler();
            const dispatchSpy = stubBus();

            await receive(TRADE_STATUS, tradeStatusEvent(statusUpdate(CREDITED, "Credited")));

            expect(dispatchSpy).toHaveBeenCalledWith(
                new AnnounceDepositCreditCommand(DEPOSITOR_ACCOUNT_ID, DEPOSIT_ID, DEPOSIT_VALUE),
            );
        });

        it("Should alert on a disputed deposit", async () => {
            stubReconciler();
            const dispatchSpy = stubBus();

            await receive(TRADE_STATUS, tradeStatusEvent(statusUpdate(DISPUTED, "Disputed")));

            expect(dispatchSpy).toHaveBeenCalledWith(
                new AlertDepositOutcomeCommand(DEPOSITOR_ACCOUNT_ID, DEPOSIT_ID, DISPUTED, "Disputed"),
            );
        });

        it("Should dispatch no command for an accepted deposit", async () => {
            stubReconciler();
            const dispatchSpy = stubBus();

            await receive(TRADE_STATUS, tradeStatusEvent(acceptedUpdate()));

            expect(dispatchSpy).not.toHaveBeenCalled();
        });

        it("Should keep listening when the reconciler fails", async () => {
            stubReconciler().mockRejectedValue(new Error("reconcile failed"));
            const logSpy = jest.spyOn(container.get(LOGGER), "log");

            await receive(TRADE_STATUS, tradeStatusEvent(sendingUpdate()));

            expect(logSpy).toHaveBeenCalledWith(expect.stringContaining("reconcile failed"));
        });

        it("Should never log the buyer's trade URL", async () => {
            stubReconciler().mockRejectedValue(new Error("reconcile failed"));
            const logSpy = jest.spyOn(container.get(LOGGER), "log");

            await receive(TRADE_STATUS, tradeStatusEvent(sendingUpdate()));

            expect(logSpy).not.toHaveBeenCalledWith(expect.stringContaining("token="));
        });
    });

    it("Should ignore a trade status with only withdrawals", async () => {
        const reconcileSpy = stubReconciler();

        await receive(TRADE_STATUS, tradeStatusEvent(withdrawalUpdate()));

        expect(reconcileSpy).not.toHaveBeenCalled();
    });

    describe("on a failed deposit", () => {
        it("Should alert with the item and CSGOEmpire's reason", async () => {
            const alertSpy = jest.spyOn(container.get(LOGGER), "error");

            await receive(DEPOSIT_FAILED, depositFailed());

            expect(alertSpy).toHaveBeenCalledWith(
                expect.stringMatching(
                    new RegExp(`${ALERT_PREFIX.replace(/[[\]]/g, "\\$&")}.*${FAILED_ITEM_ID}.*${FAILED_ERROR_KEY}`),
                ),
            );
        });
    });
});
