import { SentOfferStatus } from "../sale-offer-verification/sent-offer-status";
import { FollowUpStep } from "./follow-up-step";
import { SaleTradePhase, UNSOLD_TRADE_PHASES } from "./sale-trade-phase";

export type FollowUpFacts = {
    offerStatus: SentOfferStatus;
    tradePhase: SaleTradePhase | undefined;
    tooLateToSend: boolean;
    tradeSurelyGone: boolean;
    deadlinePassed: boolean | undefined;
    cancelTried: boolean;
};

const OPEN_STATUSES: readonly SentOfferStatus[] = [SentOfferStatus.NEEDS_CONFIRMATION, SentOfferStatus.ACTIVE];
const NOT_LISTED = undefined;
const ENDED_UNEXPECTEDLY: readonly SentOfferStatus[] = [SentOfferStatus.CANCELLED, SentOfferStatus.CLOSED];

export class SaleOfferFollowUpPolicy {
    static isSettled(tradePhase: SaleTradePhase | undefined, deadlinePassed: boolean | undefined): boolean {
        if (tradePhase === SaleTradePhase.COMPLETED) return deadlinePassed === true;
        return SaleOfferFollowUpPolicy.isUnsold(tradePhase);
    }

    static decide(facts: FollowUpFacts): FollowUpStep {
        const { offerStatus, tradePhase } = facts;
        if (offerStatus === SentOfferStatus.ACCEPTED) return FollowUpStep.ANNOUNCE_ACCEPTED;
        if (facts.cancelTried && offerStatus === SentOfferStatus.CANCELLED) return FollowUpStep.FINISH_CANCEL;
        const open = OPEN_STATUSES.includes(offerStatus);
        if (SaleOfferFollowUpPolicy.isUnsold(tradePhase)) return open ? FollowUpStep.CANCEL_OFFER : FollowUpStep.STOP;
        if (tradePhase === SaleTradePhase.COMPLETED && !open) return FollowUpStep.STOP;
        if (ENDED_UNEXPECTEDLY.includes(offerStatus)) return FollowUpStep.ALERT_UNKNOWN_CANCEL;
        if (open) return SaleOfferFollowUpPolicy.decideOpen(facts);
        return SaleOfferFollowUpPolicy.decideDeclined(facts);
    }

    private static isUnsold(tradePhase: SaleTradePhase | undefined): boolean {
        return tradePhase !== undefined && UNSOLD_TRADE_PHASES.includes(tradePhase);
    }

    private static decideOpen(facts: FollowUpFacts): FollowUpStep {
        const { offerStatus, tradePhase, tooLateToSend, tradeSurelyGone, deadlinePassed } = facts;
        if (tradePhase === SaleTradePhase.COMPLETED)
            return deadlinePassed ? FollowUpStep.CANCEL_OFFER : FollowUpStep.WAIT;
        if (tradePhase === NOT_LISTED) return tradeSurelyGone ? FollowUpStep.CANCEL_OFFER : FollowUpStep.WAIT;
        const unconfirmed = offerStatus === SentOfferStatus.NEEDS_CONFIRMATION;
        const awaited = tradePhase === SaleTradePhase.AWAITING_OFFER;
        return unconfirmed && awaited && !tooLateToSend ? FollowUpStep.RESUME_SEND : FollowUpStep.WAIT;
    }

    private static decideDeclined({ tradePhase, tooLateToSend }: FollowUpFacts): FollowUpStep {
        if (tradePhase === undefined) return FollowUpStep.STOP;
        if (tradePhase !== SaleTradePhase.AWAITING_OFFER) return FollowUpStep.ALERT_DECLINED_OFFER;
        return tooLateToSend ? FollowUpStep.TOO_LATE_TO_RESEND : FollowUpStep.RESEND;
    }
}
