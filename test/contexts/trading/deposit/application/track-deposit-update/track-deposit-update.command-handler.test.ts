import { logged } from "@/__builders__/logged.builder";
import { DEPOSIT_LOG_EVENTS } from "@/contexts/trading/deposit/application/deposit.log-events";
import type { Container } from "inversify";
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
    });

    it("Should run the status strategy for every change", async () => {
        stubReconciler();
        const executeSpy = stubStrategy();

        await container.get(TRACK_DEPOSIT_UPDATE_HANDLER).handle(command());

        expect(executeSpy.mock.calls).toEqual([[statusChange()], [creditedChangeFromDocs()]]);
    });

    it("Should log each status change as live, even when acting on it fails", async () => {
        stubReconciler();
        stubStrategy().mockRejectedValueOnce(new Error(FAILURE));

        await container.get(TRACK_DEPOSIT_UPDATE_HANDLER).handle(command());

        const changes = logged(container).entriesOf(DEPOSIT_LOG_EVENTS.STATUS_CHANGED);
        expect(changes.map(({ fields }) => [fields.previousStatus, fields.status, fields.source])).toEqual([
            [null, statusChange().status, "live"],
            [statusChange().status, creditedChangeFromDocs().status, "live"],
        ]);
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

        await container.get(TRACK_DEPOSIT_UPDATE_HANDLER).handle(command());

        expect(logged(container).entriesOf(DEPOSIT_LOG_EVENTS.UPDATE_FAILED)[0]?.error).toEqual(new Error(FAILURE));
    });

    it("Should keep going when the reconciler fails", async () => {
        stubStrategy();
        stubReconciler().mockRejectedValue(new Error("reconcile failed"));

        await container.get(TRACK_DEPOSIT_UPDATE_HANDLER).handle(command());

        expect(logged(container).entriesOf(DEPOSIT_LOG_EVENTS.RECONCILE_FAILED)[0]?.error).toEqual(
            new Error("reconcile failed"),
        );
    });

    it("Should refuse an account the bot doesn't sell for", async () => {
        const tracking = container.get(TRACK_DEPOSIT_UPDATE_HANDLER).handle(command([], OTHER_ACCOUNT_ID));

        await expect(tracking).rejects.toBeInstanceOf(UnknownAccountError);
    });
});
