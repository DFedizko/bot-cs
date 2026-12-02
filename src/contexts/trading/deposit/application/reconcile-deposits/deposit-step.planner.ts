import type { Command } from "@/packages/building-blocks/command";
import type { ActiveDepositDTO } from "../active-deposits.gateway";
import type { SaleProgress } from "../sale-progress";
import { ALERT_STATUSES, AWAITING_SEND_STATUSES, DepositStatus } from "../deposit-status";
import { PublishItemSoldCommand } from "../publish-item-sold/publish-item-sold.command";
import { MarkSaleSentCommand } from "../mark-sale-sent/mark-sale-sent.command";
import { AnnounceDepositCreditCommand } from "../announce-deposit-credit/announce-deposit-credit.command";
import { AlertDepositOutcomeCommand } from "../alert-deposit-outcome/alert-deposit-outcome.command";

const UNKNOWN_STATUS_MESSAGE = "unknown";

export class DepositStepPlanner {
    constructor(private readonly progress: SaleProgress) {}

    nextStepOf(accountId: number, deposit: ActiveDepositDTO): Command | undefined {
        const { depositId, status } = deposit;
        if (AWAITING_SEND_STATUSES.includes(status)) return this.deliveryStepOf(accountId, depositId);
        if (status === DepositStatus.CREDITED)
            return new AnnounceDepositCreditCommand(accountId, depositId, deposit.coinValue);
        if (ALERT_STATUSES.includes(status))
            return new AlertDepositOutcomeCommand(
                accountId,
                depositId,
                status,
                deposit.statusMessage ?? UNKNOWN_STATUS_MESSAGE,
            );
        return undefined;
    }

    private deliveryStepOf(accountId: number, depositId: number): Command {
        const sentOffer = this.progress.sentOfferOf(depositId);
        if (sentOffer === undefined) return new PublishItemSoldCommand(accountId, depositId);
        return new MarkSaleSentCommand(accountId, depositId, sentOffer);
    }
}
