import { SaleOfferFollowUpPolicy } from "@/contexts/delivery/domain/sale-offer-follow-up/sale-offer-follow-up-policy";
import { FollowUpStep } from "@/contexts/delivery/domain/sale-offer-follow-up/follow-up-step";
import { SaleTradePhase } from "@/contexts/delivery/domain/sale-offer-follow-up/sale-trade-phase";
import { SentOfferStatus } from "@/contexts/delivery/domain/sale-offer-verification/sent-offer-status";

type Case = [string, SentOfferStatus, SaleTradePhase | undefined, FollowUpStep];

const IN_TIME = false;
const TOO_LATE = true;
const SURELY_GONE = true;
const MAYBE_LISTED = false;
const ALL_PHASES = [...Object.values(SaleTradePhase), undefined];
const OPEN = [SentOfferStatus.NEEDS_CONFIRMATION, SentOfferStatus.ACTIVE];
const UNEXPECTED_ENDS = [SentOfferStatus.CANCELLED, SentOfferStatus.CLOSED];
const ACTIVE_PHASES = [SaleTradePhase.AWAITING_OFFER, SaleTradePhase.IN_PROGRESS, undefined];

const CASES: Case[] = [
    ...ALL_PHASES.map((phase): Case => ["accepted", SentOfferStatus.ACCEPTED, phase, FollowUpStep.ANNOUNCE_ACCEPTED]),
    ...OPEN.flatMap((status): Case[] => [
        ["open, trade cancelled", status, SaleTradePhase.CANCELLED, FollowUpStep.CANCEL_OFFER],
        ["open, trade timed out", status, SaleTradePhase.TIMED_OUT, FollowUpStep.CANCEL_OFFER],
        ["open, trade completed", status, SaleTradePhase.COMPLETED, FollowUpStep.STOP],
        ["open, trade in progress", status, SaleTradePhase.IN_PROGRESS, FollowUpStep.WAIT],
        ["open, trade no longer listed", status, undefined, FollowUpStep.CANCEL_OFFER],
    ]),
    [
        "unconfirmed, trade awaits us",
        SentOfferStatus.NEEDS_CONFIRMATION,
        SaleTradePhase.AWAITING_OFFER,
        FollowUpStep.RESUME_SEND,
    ],
    ["active, trade awaits us", SentOfferStatus.ACTIVE, SaleTradePhase.AWAITING_OFFER, FollowUpStep.WAIT],
    ...[SentOfferStatus.DECLINED, ...UNEXPECTED_ENDS].flatMap((status): Case[] => [
        ["closed, trade cancelled", status, SaleTradePhase.CANCELLED, FollowUpStep.STOP],
        ["closed, trade timed out", status, SaleTradePhase.TIMED_OUT, FollowUpStep.STOP],
        ["closed, trade completed", status, SaleTradePhase.COMPLETED, FollowUpStep.STOP],
    ]),
    ...UNEXPECTED_ENDS.flatMap((status) =>
        ACTIVE_PHASES.map((phase): Case => ["ended unexpectedly", status, phase, FollowUpStep.ALERT_UNKNOWN_CANCEL]),
    ),
    ["declined, trade awaits us", SentOfferStatus.DECLINED, SaleTradePhase.AWAITING_OFFER, FollowUpStep.RESEND],
    [
        "declined, trade in progress",
        SentOfferStatus.DECLINED,
        SaleTradePhase.IN_PROGRESS,
        FollowUpStep.ALERT_DECLINED_OFFER,
    ],
    ["declined, trade no longer listed", SentOfferStatus.DECLINED, undefined, FollowUpStep.STOP],
];

describe("SaleOfferFollowUpPolicy", () => {
    it.each(CASES)("Should decide, when the offer is %s (%s, %s), to %s", (_case, status, phase, step) => {
        const next = SaleOfferFollowUpPolicy.decide({
            offerStatus: status,
            tradePhase: phase,
            tooLateToSend: IN_TIME,
            tradeSurelyGone: SURELY_GONE,
        });

        expect(next).toBe(step);
    });

    it("Should wait for a second miss before cancelling an open offer whose trade is not listed", () => {
        const next = SaleOfferFollowUpPolicy.decide({
            offerStatus: SentOfferStatus.ACTIVE,
            tradePhase: undefined,
            tooLateToSend: IN_TIME,
            tradeSurelyGone: MAYBE_LISTED,
        });

        expect(next).toBe(FollowUpStep.WAIT);
    });

    it("Should not re-send a declined offer once it is too late to send", () => {
        const next = SaleOfferFollowUpPolicy.decide({
            offerStatus: SentOfferStatus.DECLINED,
            tradePhase: SaleTradePhase.AWAITING_OFFER,
            tooLateToSend: TOO_LATE,
            tradeSurelyGone: MAYBE_LISTED,
        });

        expect(next).toBe(FollowUpStep.TOO_LATE_TO_RESEND);
    });

    it("Should still cancel an open offer after the deadline when the trade was cancelled", () => {
        const next = SaleOfferFollowUpPolicy.decide({
            offerStatus: SentOfferStatus.ACTIVE,
            tradePhase: SaleTradePhase.CANCELLED,
            tooLateToSend: TOO_LATE,
            tradeSurelyGone: MAYBE_LISTED,
        });

        expect(next).toBe(FollowUpStep.CANCEL_OFFER);
    });

    it("Should not resume an unconfirmed offer once it is too late to send", () => {
        const next = SaleOfferFollowUpPolicy.decide({
            offerStatus: SentOfferStatus.NEEDS_CONFIRMATION,
            tradePhase: SaleTradePhase.AWAITING_OFFER,
            tooLateToSend: TOO_LATE,
            tradeSurelyGone: MAYBE_LISTED,
        });

        expect(next).toBe(FollowUpStep.WAIT);
    });
});
