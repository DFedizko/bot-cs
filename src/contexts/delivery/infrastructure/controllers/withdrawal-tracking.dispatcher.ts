import { DELIVERY_LOG_EVENTS } from "../../application/delivery.log-events";
import type { CommandBus } from "@/packages/application/command-bus";
import type { Logger } from "@/packages/application/logger";
import { CS_APP_ID } from "@/contexts/shared-kernel/domain/cs-app-id";
import { StartDeliveryCommand } from "../../application/start-delivery/start-delivery.command";
import { TrackDeliveryCommand } from "../../application/track-delivery/track-delivery.command";
import { StopDeliveryTrackingCommand } from "../../application/stop-delivery-tracking/stop-delivery-tracking.command";
import { EndPurchaseCommand } from "../../application/end-purchase/end-purchase.command";
import type { PurchaseOutcome } from "@/contexts/shared-kernel/events/purchase-outcome";
import { CSG_PURCHASE_OUTCOMES, CSG_UNTRACKED_STATUSES } from "../gateways/csg-purchase-outcomes";
import { CsgItemDetails } from "../gateways/csg-item-details";
import type { TradeStatusMessage } from "../http/csgoempire/types/trade-status";
import type { TradeWithdrawal } from "../http/csgoempire/types/trade-withdrawal";
import { RecommendedPrice } from "@/contexts/shared-kernel/domain/recommended-price";

const SENT: TradeStatusMessage = "Sent";
const DATE_TIME_SEPARATOR = " ";
const ISO_SEPARATOR = "T";
const UTC_SUFFIX = "Z";
const MS_IN_SECOND = 1000;
const NO_DEADLINE = 0;

export class WithdrawalTrackingDispatcher {
    constructor(
        private readonly commandBus: CommandBus,
        private readonly logger: Logger,
    ) {}

    async dispatchFor(accountId: number, withdrawal: TradeWithdrawal): Promise<void> {
        try {
            await this.dispatchByStatus(accountId, withdrawal);
        } catch (error) {
            const fields = { tradeId: withdrawal.id, accountId, status: withdrawal.status_message };
            this.logger.error(DELIVERY_LOG_EVENTS.TRADE_UNHANDLED, fields, error);
        }
    }

    private dispatchByStatus(accountId: number, withdrawal: TradeWithdrawal): Promise<void> {
        if (withdrawal.status_message === SENT) return this.startTracking(accountId, withdrawal);
        if (CSG_UNTRACKED_STATUSES.includes(withdrawal.status)) return this.finish(accountId, withdrawal);
        return Promise.resolve();
    }

    private async startTracking(accountId: number, withdrawal: TradeWithdrawal): Promise<void> {
        const assetId = withdrawal.item.asset_id;
        if (assetId === undefined)
            return this.logger.warn(DELIVERY_LOG_EVENTS.NO_ASSET_ID, { tradeId: withdrawal.id, accountId });
        await this.commandBus.dispatch(this.startCommand(accountId, withdrawal, String(assetId)));
        await this.commandBus.dispatch(
            new TrackDeliveryCommand(withdrawal.id, this.sentAtOf(withdrawal), this.expiresAtOf(withdrawal)),
        );
    }

    private async finish(accountId: number, withdrawal: TradeWithdrawal): Promise<void> {
        const outcome = CSG_PURCHASE_OUTCOMES.get(withdrawal.status);
        if (outcome) await this.commandBus.dispatch(this.endCommand(accountId, withdrawal, outcome));
        await this.stopTracking(accountId, withdrawal);
    }

    private endCommand(accountId: number, withdrawal: TradeWithdrawal, outcome: PurchaseOutcome): EndPurchaseCommand {
        const purchase = {
            accountId,
            purchaseId: withdrawal.id,
            depositId: withdrawal.item_id,
            marketHashName: withdrawal.item.market_name,
            valueCents: withdrawal.total_value,
            recommendedCents: this.recommendedCentsOf(withdrawal),
            wearFloat: withdrawal.item.wear ?? null,
            outcome,
            boughtAt: this.timeOf(withdrawal.created_at) ?? null,
            endedAt: this.timeOf(withdrawal.updated_at) ?? null,
        };
        return new EndPurchaseCommand(purchase, withdrawal.status_message);
    }

    private recommendedCentsOf({ item, total_value }: TradeWithdrawal): number | null {
        return RecommendedPrice.centsFromCoins(item.suggested_price, total_value);
    }

    private stopTracking(accountId: number, withdrawal: TradeWithdrawal): Promise<void> {
        return this.commandBus.dispatch(
            new StopDeliveryTrackingCommand({ tradeId: withdrawal.id, accountId, reason: withdrawal.status_message }),
        );
    }

    private sentAtOf(withdrawal: TradeWithdrawal): number | undefined {
        return this.timeOf(withdrawal.updated_at);
    }

    private expiresAtOf({ metadata }: TradeWithdrawal): number | undefined {
        return metadata.expires_at > NO_DEADLINE ? metadata.expires_at * MS_IN_SECOND : undefined;
    }

    private timeOf(reported: string): number | undefined {
        const time = Date.parse(`${reported.replace(DATE_TIME_SEPARATOR, ISO_SEPARATOR)}${UTC_SUFFIX}`);
        return Number.isNaN(time) ? undefined : time;
    }

    private startCommand(accountId: number, withdrawal: TradeWithdrawal, assetId: string): StartDeliveryCommand {
        return new StartDeliveryCommand({
            tradeId: withdrawal.id,
            tradeOfferId: withdrawal.tradeoffer_id,
            accountId,
            assetId,
            marketName: withdrawal.item.market_name,
            appId: CS_APP_ID,
            sellerSteamId: withdrawal.metadata.partner?.steam_id,
            purchase: {
                depositId: withdrawal.item_id,
                priceCents: withdrawal.total_value,
                recommendedPriceCents: this.recommendedCentsOf(withdrawal),
                wearFloat: withdrawal.item.wear ?? null,
                itemDetails: CsgItemDetails.of(withdrawal.item),
                reportedAt: this.timeOf(withdrawal.created_at) ?? null,
            },
        });
    }
}
