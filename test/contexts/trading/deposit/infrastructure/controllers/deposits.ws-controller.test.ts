import type { Container } from "inversify";
import { COMMAND_BUS, LOGGER } from "@/packages/external/di/packages.identifiers";
import {
    CSG_DEPOSIT_WS_CLIENT,
    DEPOSITS_WS_CONTROLLER,
} from "@/contexts/trading/deposit/external/di/deposit.identifiers";
import { TrackDepositUpdateCommand } from "@/contexts/trading/deposit/application/track-deposit-update/track-deposit-update.command";
import { AlertDepositFailureCommand } from "@/contexts/trading/deposit/application/alert-deposit-failure/alert-deposit-failure.command";
import { depositTestContainer } from "../../__builders__/deposit-test-container.builder";
import {
    CsgDepositWsClientFakeAdapter,
    DEPOSITOR_ACCOUNT_ID,
} from "../../external/ws/csgoempire/csg-deposit.ws-client.fake-adapter";
import { DEPOSIT_ID } from "../../external/http/csgoempire/__mocks__/active-trades.mock";
import {
    sellerClickedSendUpdate,
    sendingUpdate,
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
const MALFORMED_PAYLOADS = [null, "garbage", [null], [{ type: "deposit" }], [{ type: "deposit", data: { id: "x" } }]];

let container: Container;

const wsClient = () => container.get(CSG_DEPOSIT_WS_CLIENT) as CsgDepositWsClientFakeAdapter;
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
        it("Should track the update of the account", async () => {
            const dispatchSpy = stubBus();

            await receive(TRADE_STATUS, tradeStatusEvent(sendingUpdate()));

            expect(dispatchSpy).toHaveBeenCalledWith(
                new TrackDepositUpdateCommand({
                    accountId: DEPOSITOR_ACCOUNT_ID,
                    changes: [expect.objectContaining({ accountId: DEPOSITOR_ACCOUNT_ID, depositId: DEPOSIT_ID })],
                }),
            );
        });

        it("Should track several updates with one command", async () => {
            const dispatchSpy = stubBus();

            await receive(TRADE_STATUS, tradeStatusEvent(sendingUpdate(), sellerClickedSendUpdate()));

            expect(dispatchSpy).toHaveBeenCalledTimes(1);
        });

        it("Should ignore a trade status with only withdrawals", async () => {
            const dispatchSpy = stubBus();

            await receive(TRADE_STATUS, tradeStatusEvent(withdrawalUpdate()));

            expect(dispatchSpy).not.toHaveBeenCalled();
        });

        it.each(MALFORMED_PAYLOADS)("Should not throw on %p", async (payload) => {
            const receiving = receive(TRADE_STATUS, payload);

            await expect(receiving).resolves.toBeUndefined();
        });
    });

    describe("on a failed deposit", () => {
        it("Should alert on the failure of the account", async () => {
            const dispatchSpy = stubBus();

            await receive(DEPOSIT_FAILED, depositFailedFromDocs());

            expect(dispatchSpy).toHaveBeenCalledWith(
                new AlertDepositFailureCommand({
                    accountId: DEPOSITOR_ACCOUNT_ID,
                    failures: [expect.objectContaining({ itemId: FAILED_ITEM_ID, errorKey: FAILED_ERROR_KEY })],
                }),
            );
        });

        it("Should not throw on a malformed failed deposit", async () => {
            const receiving = receive(DEPOSIT_FAILED, [{ response: null }]);

            await expect(receiving).resolves.toBeUndefined();
        });
    });
});
