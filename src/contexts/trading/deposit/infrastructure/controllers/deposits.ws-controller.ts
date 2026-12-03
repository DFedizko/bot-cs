import type { CommandDispatcher } from "@/packages/infrastructure/command-bus/command-dispatcher";
import { TrackDepositUpdateCommand } from "../../application/track-deposit-update/track-deposit-update.command";
import { AlertDepositFailureCommand } from "../../application/alert-deposit-failure/alert-deposit-failure.command";
import type { CsgDepositWsClient } from "../ws/csgoempire/csg-deposit.ws-client";
import { DepositWsPayloadReader } from "../ws/csgoempire/deposit-ws-payload.reader";

const TRADE_STATUS = "trade_status";
const DEPOSIT_FAILED = "deposit_failed";

export class DepositsWsController {
    constructor(
        private readonly wsClient: CsgDepositWsClient,
        private readonly dispatcher: CommandDispatcher,
    ) {
        wsClient.on(TRADE_STATUS, (payload: unknown) => this.onTradeStatus(payload));
        wsClient.on(DEPOSIT_FAILED, (payload: unknown) => this.onDepositFailed(payload));
    }

    private async onTradeStatus(payload: unknown): Promise<void> {
        const accountId = this.wsClient.accountId;
        const changes = DepositWsPayloadReader.changesOf(accountId, payload);
        if (changes.length === 0) return;
        await this.dispatcher.dispatch(new TrackDepositUpdateCommand({ accountId, changes }), { accountId });
    }

    private async onDepositFailed(payload: unknown): Promise<void> {
        const accountId = this.wsClient.accountId;
        const failures = DepositWsPayloadReader.failuresOf(payload);
        await this.dispatcher.dispatch(new AlertDepositFailureCommand({ accountId, failures }), { accountId });
    }
}
