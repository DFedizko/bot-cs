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
    statusUpdateFromDocs,
    tradeStatusEvent,
    withdrawalUpdate,
} from "../../external/ws/csgoempire/__mocks__/deposit-trade-status.mock";
import {
    depositFailedFromDocs,
    FAILED_ERROR_KEY,
    FAILED_ITEM_ID,
} from "../../external/ws/csgoempire/__mocks__/deposit-failed.from-docs.mock";

const TRADE_STATUS = "trade_status";
const DEPOSIT_FAILED = "deposit_failed";
const ALERT_PREFIX = "[DEPOSIT ALERT]";
const CREDITED_FROM_DOCS = 10;
const DISPUTED_FROM_DOCS = 11;
const UNKNOWN_STATUS = 12;
const TRADE_URL_TOKEN = "hi";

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

            await receive(TRADE_STATUS, tradeStatusEvent(statusUpdateFromDocs(CREDITED_FROM_DOCS, "Credited")));

            expect(dispatchSpy).toHaveBeenCalledWith(
                new AnnounceDepositCreditCommand(DEPOSITOR_ACCOUNT_ID, DEPOSIT_ID, DEPOSIT_VALUE),
            );
        });

        it("Should announce a credited deposit even without its value", async () => {
            stubReconciler();
            const dispatchSpy = stubBus();
            const { data } = statusUpdateFromDocs(CREDITED_FROM_DOCS, "Credited");

            await receive(TRADE_STATUS, [{ type: "deposit", data: { ...data, total_value: undefined } }]);

            expect(dispatchSpy).toHaveBeenCalledWith(
                new AnnounceDepositCreditCommand(DEPOSITOR_ACCOUNT_ID, DEPOSIT_ID, null),
            );
        });

        it("Should alert on a disputed deposit", async () => {
            stubReconciler();
            const dispatchSpy = stubBus();

            await receive(TRADE_STATUS, tradeStatusEvent(statusUpdateFromDocs(DISPUTED_FROM_DOCS, "Disputed")));

            expect(dispatchSpy).toHaveBeenCalledWith(
                new AlertDepositOutcomeCommand(DEPOSITOR_ACCOUNT_ID, DEPOSIT_ID, DISPUTED_FROM_DOCS, "Disputed"),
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

    describe("when the event isn't what the contract expects", () => {
        it.each([null, "garbage", [null], [{ type: "deposit" }], [{ type: "deposit", data: { id: "x" } }]])(
            "Should not throw on %p",
            async (payload) => {
                const receiving = receive(TRADE_STATUS, payload);

                await expect(receiving).resolves.toBeUndefined();
            },
        );

        it("Should alert on a status it doesn't know", async () => {
            stubReconciler();
            const alertSpy = jest.spyOn(container.get(LOGGER), "error");

            const update = sendingUpdate();

            await receive(TRADE_STATUS, [{ ...update, data: { ...update.data, status: UNKNOWN_STATUS } }]);

            expect(alertSpy).toHaveBeenCalledWith(expect.stringContaining(String(UNKNOWN_STATUS)));
        });

        it("Should redact the trade URL token from the raw event it alerts with", async () => {
            stubReconciler();
            const alertSpy = jest.spyOn(container.get(LOGGER), "error");
            const update = sendingUpdate();

            await receive(TRADE_STATUS, [{ ...update, data: { ...update.data, status: UNKNOWN_STATUS } }]);

            expect(alertSpy).not.toHaveBeenCalledWith(expect.stringContaining(`token=${TRADE_URL_TOKEN}`));
        });

        it("Should not throw on a malformed failed deposit", async () => {
            const receiving = receive(DEPOSIT_FAILED, [{ response: null }]);

            await expect(receiving).resolves.toBeUndefined();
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

            await receive(DEPOSIT_FAILED, depositFailedFromDocs());

            expect(alertSpy).toHaveBeenCalledWith(
                expect.stringMatching(
                    new RegExp(`${ALERT_PREFIX.replace(/[[\]]/g, "\\$&")}.*${FAILED_ITEM_ID}.*${FAILED_ERROR_KEY}`),
                ),
            );
        });
    });
});
