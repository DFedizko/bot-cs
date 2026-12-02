import type { Command } from "@/packages/building-blocks/command";
import type { Logger } from "@/packages/application/logger";
import type { CommandDispatcher } from "@/packages/infrastructure/command-bus/command-dispatcher";
import type { DepositReconciler } from "../../application/reconcile-deposits/deposit.reconciler";
import { AnnounceDepositCreditCommand } from "../../application/announce-deposit-credit/announce-deposit-credit.command";
import { AlertDepositOutcomeCommand } from "../../application/alert-deposit-outcome/alert-deposit-outcome.command";
import { ALERT_STATUSES, DepositStatus } from "../../application/deposit-status";
import { DEPOSIT_ALERT } from "../../application/deposit-alert";
import type { CsgDepositWsClient } from "../ws/csgoempire/csg-deposit.ws-client";
import type {
    DepositTradeStatusData,
    DepositTradeStatusEvent,
    DepositTradeStatusUpdate,
} from "../ws/csgoempire/deposit-trade-status";
import type { DepositFailedEvent, DepositFailure } from "../ws/csgoempire/deposit-failed";

const TRADE_STATUS = "trade_status";
const DEPOSIT_FAILED = "deposit_failed";
const DEPOSIT_TYPE = "deposit";
const UNKNOWN_REASON = "unknown error";
const NO_STATUS_MESSAGE = "";

export class DepositsWsController {
    constructor(
        private readonly wsClient: CsgDepositWsClient,
        private readonly reconciler: DepositReconciler,
        private readonly dispatcher: CommandDispatcher,
        private readonly logger: Logger,
    ) {
        wsClient.on(TRADE_STATUS, (event: DepositTradeStatusEvent) => this.onTradeStatus(event));
        wsClient.on(DEPOSIT_FAILED, (event: DepositFailedEvent) => this.onDepositFailed(event));
    }

    private async onTradeStatus(event: DepositTradeStatusEvent): Promise<void> {
        const deposits = event.filter((update): update is DepositTradeStatusUpdate => update.type === DEPOSIT_TYPE);
        if (deposits.length === 0) return;
        const accountId = this.wsClient.accountId;
        await Promise.all(deposits.map(({ data }) => this.dispatchOutcome(accountId, data)));
        await this.wakeReconciler(accountId);
    }

    private async dispatchOutcome(accountId: number, data: DepositTradeStatusData): Promise<void> {
        const command = this.outcomeCommandOf(accountId, data);
        if (command) await this.dispatcher.dispatch(command, { accountId, depositId: data.id });
    }

    private outcomeCommandOf(
        accountId: number,
        { id, status, status_message, total_value }: DepositTradeStatusData,
    ): Command | undefined {
        if (status === DepositStatus.CREDITED) return new AnnounceDepositCreditCommand(accountId, id, total_value);
        if (status !== undefined && ALERT_STATUSES.includes(status))
            return new AlertDepositOutcomeCommand(accountId, id, status, status_message ?? NO_STATUS_MESSAGE);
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

    private onDepositFailed(event: DepositFailedEvent): void {
        event.forEach((failure) => this.alertFailure(failure));
    }

    private alertFailure({ response }: DepositFailure): void {
        const { item_id, error_key, message } = response.data;
        this.logger.error(`${DEPOSIT_ALERT} Deposit of item ${item_id} failed: ${error_key} (${message})`);
    }
}
