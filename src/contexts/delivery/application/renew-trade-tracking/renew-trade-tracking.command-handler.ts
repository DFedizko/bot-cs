import { TRACKING_ALERT, TRADE_TRACKING_LOG_EVENTS } from "../trade-tracking.log-events";
import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import type { Logger } from "@/packages/application/logger";
import { RenewTradeTrackingCommand } from "./renew-trade-tracking.command";
import type { TradeTrackingGateway, TradeTrackingStatusDTO } from "./trade-tracking.gateway";
import type { TrackingTokenGateway } from "./tracking-token.gateway";
import type { TradeTrackingRenewals } from "./trade-tracking-renewals";
import type { RenewalClock } from "./renewal-clock";
import { TrackedAccountMismatchError } from "./errors/tracked-account-mismatch.error";
import { ShortLivedTrackingError } from "./errors/short-lived-tracking.error";

const HOUR_MS = 60 * 60 * 1000;
const RENEWAL_MARGIN_MS = 2 * HOUR_MS;
const FAILURES_BEFORE_ALERT = 3;
const UNPAID_SALES_WARNING = "CSGOEmpire pays no sale without it";

export type RenewTrackingPorts = {
    tracking: TradeTrackingGateway;
    tokens: TrackingTokenGateway;
    renewals: TradeTrackingRenewals;
    clock: RenewalClock;
};

type ActiveTracking = TradeTrackingStatusDTO & { expiresAtMs: number };

export class RenewTradeTrackingCommandHandler implements CommandHandler<RenewTradeTrackingCommand> {
    constructor(
        private readonly ports: RenewTrackingPorts,
        private readonly logger: Logger,
    ) {}

    subscribedTo(): string {
        return RenewTradeTrackingCommand.COMMAND_NAME;
    }

    async handle({ accountId }: RenewTradeTrackingCommand): Promise<void> {
        try {
            await this.renewWhenDue(accountId);
        } catch (error) {
            this.retryAfter(accountId, error);
        }
    }

    private async renewWhenDue(accountId: number): Promise<void> {
        const status = await this.ports.tracking.getStatus();
        if (this.lastsBeyondMargin(status)) return this.planRenewal(accountId, status);
        const renewed = await this.renew(accountId, status);
        this.logger.info(TRADE_TRACKING_LOG_EVENTS.RENEWED, {
            accountId,
            expiresAt: new Date(renewed.expiresAtMs).toISOString(),
        });
        this.planRenewal(accountId, renewed);
    }

    private lastsBeyondMargin(status: TradeTrackingStatusDTO): status is ActiveTracking {
        if (!status.hasToken || status.expiresAtMs === undefined) return false;
        return status.expiresAtMs - this.ports.clock.now() > RENEWAL_MARGIN_MS;
    }

    private planRenewal(accountId: number, status: ActiveTracking): void {
        this.ports.renewals.renewAt(accountId, status.expiresAtMs - RENEWAL_MARGIN_MS);
    }

    private async renew(accountId: number, current: TradeTrackingStatusDTO): Promise<ActiveTracking> {
        const { steamId, token } = await this.ports.tokens.readToken(accountId);
        if (steamId !== current.steamId) throw new TrackedAccountMismatchError(steamId, current.steamId);
        await this.ports.tracking.updateToken(token);
        const renewed = await this.ports.tracking.getStatus();
        if (!this.lastsBeyondMargin(renewed)) throw new ShortLivedTrackingError();
        return renewed;
    }

    private retryAfter(accountId: number, error: unknown): void {
        const failures = this.ports.renewals.retryLater(accountId);
        const fields = { accountId, failures };
        if (!this.needsAlert(failures, error))
            return this.logger.warn(TRADE_TRACKING_LOG_EVENTS.RENEWAL_FAILED, fields, error);
        const alert = { alert: TRACKING_ALERT, consequence: UNPAID_SALES_WARNING };
        this.logger.error(TRADE_TRACKING_LOG_EVENTS.RENEWAL_FAILED, { ...fields, ...alert }, error);
    }

    private needsAlert(failures: number, error: unknown): boolean {
        return failures >= FAILURES_BEFORE_ALERT || error instanceof TrackedAccountMismatchError;
    }
}
