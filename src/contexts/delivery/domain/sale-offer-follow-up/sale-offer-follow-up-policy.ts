import { SentOfferStatus } from "../sale-offer-verification/sent-offer-status";
import { FollowUpStep } from "./follow-up-step";
import { SaleTradePhase } from "./sale-trade-phase";

export type FollowUpFacts = {
    offerStatus: SentOfferStatus;
    tradePhase: SaleTradePhase | undefined;
    tooLateToSend: boolean;
    tradeSurelyGone: boolean;
};

const OPEN_STATUSES: readonly SentOfferStatus[] = [SentOfferStatus.NEEDS_CONFIRMATION, SentOfferStatus.ACTIVE];
const ENDED_BY_CSG: readonly (SaleTradePhase | undefined)[] = [SaleTradePhase.CANCELLED, SaleTradePhase.TIMED_OUT];
const NOT_LISTED = undefined;
const ENDED_UNEXPECTEDLY: readonly SentOfferStatus[] = [SentOfferStatus.CANCELLED, SentOfferStatus.CLOSED];

export class SaleOfferFollowUpPolicy {
    static decide(facts: FollowUpFacts): FollowUpStep {
        const { offerStatus, tradePhase } = facts;
        if (offerStatus === SentOfferStatus.ACCEPTED) return FollowUpStep.ANNOUNCE_ACCEPTED;
        const open = OPEN_STATUSES.includes(offerStatus);
        if (ENDED_BY_CSG.includes(tradePhase)) return open ? FollowUpStep.CANCEL_OFFER : FollowUpStep.STOP;
        if (tradePhase === SaleTradePhase.COMPLETED) return FollowUpStep.STOP;
        if (ENDED_UNEXPECTEDLY.includes(offerStatus)) return FollowUpStep.ALERT_UNKNOWN_CANCEL;
        if (open) return SaleOfferFollowUpPolicy.decideOpen(facts);
        return SaleOfferFollowUpPolicy.decideDeclined(facts);
    }

    private static decideOpen(facts: FollowUpFacts): FollowUpStep {
        const { offerStatus, tradePhase, tooLateToSend, tradeSurelyGone } = facts;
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
