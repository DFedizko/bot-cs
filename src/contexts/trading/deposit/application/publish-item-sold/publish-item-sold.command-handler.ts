import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import type { EventBus } from "@/packages/application/event-bus";
import type { Clock } from "@/packages/application/clock";
import type { Logger } from "@/packages/application/logger";
import { CS_APP_ID } from "@/contexts/shared-kernel/domain/cs-app-id";
import { ItemSoldEvent } from "@/contexts/shared-kernel/events/item-sold.event";
import type { ActiveDepositDTO, ActiveDepositsGateway } from "../active-deposits.gateway";
import type { OwnAccount } from "../own-account";
import type { SaleProgress } from "../sale-progress";
import { AWAITING_SEND_STATUSES } from "../deposit-status";
import { DEPOSIT_ALERT } from "../deposit-alert";
import { TradeUrlPartner } from "../trade-url-partner";
import { PublishItemSoldCommand } from "./publish-item-sold.command";

type Unsafety = { key: string; reason: string };

export class PublishItemSoldCommandHandler implements CommandHandler<PublishItemSoldCommand> {
    constructor(
        private readonly ownAccount: OwnAccount,
        private readonly deposits: ActiveDepositsGateway,
        private readonly progress: SaleProgress,
        private readonly eventBus: EventBus,
        private readonly clock: Clock,
        private readonly logger: Logger,
    ) {}

    subscribedTo(): string {
        return PublishItemSoldCommand.COMMAND_NAME;
    }

    async handle({ accountId, depositId }: PublishItemSoldCommand): Promise<void> {
        this.ownAccount.verify(accountId);
        const deposits = await this.deposits.listActive();
        const deposit = deposits.find((candidate) => candidate.depositId === depositId);
        if (!deposit || !this.awaitsDelivery(deposit)) return;
        const unsafety = this.findUnsafety(deposit);
        if (unsafety) return this.alertOnce(deposit, unsafety);
        if (!this.progress.claimSale(depositId)) return;
        await this.publishOrRelease(accountId, deposit);
    }

    private awaitsDelivery(deposit: ActiveDepositDTO): boolean {
        const offerSent = this.progress.sentOfferOf(deposit.depositId) !== undefined;
        return AWAITING_SEND_STATUSES.includes(deposit.status) && !offerSent;
    }

    private findUnsafety(deposit: ActiveDepositDTO): Unsafety | undefined {
        if (this.clock.now() >= deposit.deadline)
            return { key: "deadline", reason: "its deadline passed before the item was announced as sold" };
        if (deposit.appId !== CS_APP_ID)
            return { key: "app", reason: `its item belongs to app ${deposit.appId}, not CS2` };
        if (TradeUrlPartner.steamIdOf(deposit.tradeUrl) !== deposit.buyerSteamId)
            return { key: "partner", reason: "the trade URL's partner is not the buyer CSGOEmpire names" };
        return undefined;
    }

    private alertOnce(deposit: ActiveDepositDTO, { key, reason }: Unsafety): void {
        if (!this.progress.claimAlert(`${deposit.depositId}:sold:${key}`)) return;
        this.logger.error(`${DEPOSIT_ALERT} Not delivering deposit "${deposit.depositId}": ${reason}`);
    }

    private async publishOrRelease(accountId: number, deposit: ActiveDepositDTO): Promise<void> {
        try {
            await this.eventBus.publish([this.itemSoldOf(accountId, deposit)]);
        } catch (error: unknown) {
            this.progress.releaseSale(deposit.depositId);
            throw error;
        }
    }

    private itemSoldOf(accountId: number, deposit: ActiveDepositDTO): ItemSoldEvent {
        return new ItemSoldEvent({
            accountId,
            depositId: deposit.depositId,
            assetId: deposit.assetId,
            appId: deposit.appId,
            marketHashName: deposit.marketHashName,
            buyerSteamId: deposit.buyerSteamId,
            tradeUrl: deposit.tradeUrl,
            deadline: new Date(deposit.deadline).toISOString(),
        });
    }
}
