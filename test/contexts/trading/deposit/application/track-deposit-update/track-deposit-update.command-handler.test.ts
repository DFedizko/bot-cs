import type { Container } from "inversify";
import { LOGGER } from "@/packages/external/di/packages.identifiers";
import {
    DEPOSIT_RECONCILER,
    DEPOSIT_STATUS_STRATEGY,
    TRACK_DEPOSIT_UPDATE_HANDLER,
} from "@/contexts/trading/deposit/external/di/deposit.identifiers";
import { TrackDepositUpdateCommand } from "@/contexts/trading/deposit/application/track-deposit-update/track-deposit-update.command";
import { UnknownAccountError } from "@/contexts/trading/deposit/application/unknown-account.error";
import { depositTestContainer } from "../../__builders__/deposit-test-container.builder";
import { DEPOSITOR_ACCOUNT_ID } from "../../external/ws/csgoempire/csg-deposit.ws-client.fake-adapter";
import { creditedChangeFromDocs, statusChange } from "./__mocks__/deposit-status-change.mock";

const OTHER_ACCOUNT_ID = 1;
const FAILURE = "bus down";

let container: Container;

const command = (changes = [statusChange(), creditedChangeFromDocs()], accountId = DEPOSITOR_ACCOUNT_ID) =>
    new TrackDepositUpdateCommand({ accountId, changes });
const stubReconciler = () => jest.spyOn(container.get(DEPOSIT_RECONCILER), "reconcile").mockResolvedValue();
const stubStrategy = () => jest.spyOn(container.get(DEPOSIT_STATUS_STRATEGY), "execute").mockResolvedValue();

describe("TrackDepositUpdateCommandHandler", () => {
    beforeEach(() => {
        container = depositTestContainer();
        jest.spyOn(container.get(LOGGER), "log").mockImplementation(() => {});
    });

    it("Should run the status strategy for every change", async () => {
        stubReconciler();
        const executeSpy = stubStrategy();

        await container.get(TRACK_DEPOSIT_UPDATE_HANDLER).handle(command());

        expect(executeSpy.mock.calls).toEqual([[statusChange()], [creditedChangeFromDocs()]]);
    });

    it("Should wake the reconciler of the account once", async () => {
        stubStrategy();
        const reconcileSpy = stubReconciler();

        await container.get(TRACK_DEPOSIT_UPDATE_HANDLER).handle(command());

        expect(reconcileSpy.mock.calls).toEqual([[DEPOSITOR_ACCOUNT_ID]]);
    });

    it("Should still wake the reconciler when a change fails", async () => {
        stubStrategy().mockRejectedValueOnce(new Error(FAILURE));
        const reconcileSpy = stubReconciler();

        await container.get(TRACK_DEPOSIT_UPDATE_HANDLER).handle(command());

        expect(reconcileSpy).toHaveBeenCalledTimes(1);
    });

    it("Should log a change that failed", async () => {
        stubReconciler();
        stubStrategy().mockRejectedValueOnce(new Error(FAILURE));
        const logSpy = jest.spyOn(container.get(LOGGER), "log");

        await container.get(TRACK_DEPOSIT_UPDATE_HANDLER).handle(command());

        expect(logSpy).toHaveBeenCalledWith(expect.stringContaining(FAILURE));
    });

    it("Should keep going when the reconciler fails", async () => {
        stubStrategy();
        stubReconciler().mockRejectedValue(new Error("reconcile failed"));
        const logSpy = jest.spyOn(container.get(LOGGER), "log");

        await container.get(TRACK_DEPOSIT_UPDATE_HANDLER).handle(command());

        expect(logSpy).toHaveBeenCalledWith(expect.stringContaining("reconcile failed"));
    });

    it("Should refuse an account the bot doesn't sell for", async () => {
        const tracking = container.get(TRACK_DEPOSIT_UPDATE_HANDLER).handle(command([], OTHER_ACCOUNT_ID));

        await expect(tracking).rejects.toBeInstanceOf(UnknownAccountError);
    });
});
