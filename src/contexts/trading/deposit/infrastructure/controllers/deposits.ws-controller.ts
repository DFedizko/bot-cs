import type { Command } from "@/packages/building-blocks/command";
import type { Logger } from "@/packages/application/logger";
import type { CommandDispatcher } from "@/packages/infrastructure/command-bus/command-dispatcher";
import type { DepositReconciler } from "../../application/reconcile-deposits/deposit.reconciler";
import { AnnounceDepositCreditCommand } from "../../application/announce-deposit-credit/announce-deposit-credit.command";
import { AlertDepositOutcomeCommand } from "../../application/alert-deposit-outcome/alert-deposit-outcome.command";
import { ALERT_STATUSES, DepositStatus } from "../../application/deposit-status";
import { DEPOSIT_ALERT } from "../../application/deposit-alert";
import type { CsgDepositWsClient } from "../ws/csgoempire/csg-deposit.ws-client";
import {
    type DepositFailureNotice,
    type DepositStatusChange,
    DepositWsPayloadReader,
} from "../ws/csgoempire/deposit-ws-payload.reader";

const TRADE_STATUS = "trade_status";
const DEPOSIT_FAILED = "deposit_failed";
const UNKNOWN_REASON = "unknown error";
const UNKNOWN_TEXT = "unknown";
const TRADE_URL_TOKEN = /token=[^&"\\]+/g;
const REDACTED_TOKEN = "token=<redacted>";

export class DepositsWsController {
    static readonly KNOWN_STATUSES: readonly number[] = [-1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 14, 15];

    constructor(
        private readonly wsClient: CsgDepositWsClient,
        private readonly reconciler: DepositReconciler,
        private readonly dispatcher: CommandDispatcher,
        private readonly logger: Logger,
    ) {
        wsClient.on(TRADE_STATUS, (payload: unknown) => this.onTradeStatus(payload));
        wsClient.on(DEPOSIT_FAILED, (payload: unknown) => this.onDepositFailed(payload));
    }

    private async onTradeStatus(payload: unknown): Promise<void> {
        const changes = DepositWsPayloadReader.changesOf(payload);
        if (changes.length === 0) return;
        const accountId = this.wsClient.accountId;
        changes.filter((change) => this.isUnknown(change)).forEach((change) => this.alertUnknown(change));
        await Promise.all(changes.map((change) => this.dispatchOutcome(accountId, change)));
        await this.wakeReconciler(accountId);
    }

    private isUnknown({ status }: DepositStatusChange): boolean {
        return status !== undefined && !DepositsWsController.KNOWN_STATUSES.includes(status);
    }

    private alertUnknown({ depositId, status, raw }: DepositStatusChange): void {
        const redacted = JSON.stringify(raw).replace(TRADE_URL_TOKEN, REDACTED_TOKEN);
        this.logger.error(`${DEPOSIT_ALERT} Deposit "${depositId}" has unknown status ${status}: ${redacted}`);
    }

    private async dispatchOutcome(accountId: number, change: DepositStatusChange): Promise<void> {
        const command = this.outcomeCommandOf(accountId, change);
        if (command) await this.dispatcher.dispatch(command, { accountId, depositId: change.depositId });
    }

    private outcomeCommandOf(accountId: number, change: DepositStatusChange): Command | undefined {
        const { depositId, status, statusMessage = UNKNOWN_TEXT, coinValue } = change;
        if (status === DepositStatus.CREDITED && coinValue !== undefined)
            return new AnnounceDepositCreditCommand(accountId, depositId, coinValue);
        if (status !== undefined && ALERT_STATUSES.includes(status))
            return new AlertDepositOutcomeCommand(accountId, depositId, status, statusMessage);
        return undefined;
    }

    private async wakeReconciler(accountId: number): Promise<void> {
        try {
            await this.reconciler.reconcile(accountId);
        } catch (error: unknown) {
            const reason = error instanceof Error ? error.message : UNKNOWN_REASON;
            this.logger.log(`Couldn't reconcile the deposits of account ${accountId}: ${reason}`);
        }
    }

    private onDepositFailed(payload: unknown): void {
        DepositWsPayloadReader.failuresOf(payload).forEach((failure) => this.alertFailure(failure));
    }

    private alertFailure({ itemId, errorKey = UNKNOWN_TEXT, message = UNKNOWN_TEXT }: DepositFailureNotice): void {
        this.logger.error(
            `${DEPOSIT_ALERT} Deposit of item ${itemId ?? UNKNOWN_TEXT} failed: ${errorKey} (${message})`,
        );
    }
}
