import type { Command } from "@/packages/building-blocks/command";
import type { ActiveDepositDTO } from "../active-deposits.gateway";
import type { SaleProgress } from "../sale-progress";
import { AWAITING_SEND_STATUSES } from "../deposit-status";
import { PublishItemSoldCommand } from "../publish-item-sold/publish-item-sold.command";
import { MarkSaleSentCommand } from "../mark-sale-sent/mark-sale-sent.command";

export class DepositStepPlanner {
    constructor(private readonly progress: SaleProgress) {}

    deliveryStepOf(accountId: number, { depositId, status }: ActiveDepositDTO): Command | undefined {
        if (!AWAITING_SEND_STATUSES.includes(status)) return undefined;
        const sentOffer = this.progress.sentOfferOf(depositId);
        if (sentOffer === undefined) return new PublishItemSoldCommand(accountId, depositId);
        return new MarkSaleSentCommand(accountId, depositId, sentOffer);
    }
}
