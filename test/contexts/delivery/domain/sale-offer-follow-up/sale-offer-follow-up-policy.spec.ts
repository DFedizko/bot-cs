import { SaleOfferFollowUpPolicy } from "@/contexts/delivery/domain/sale-offer-follow-up/sale-offer-follow-up-policy";
import { FollowUpStep } from "@/contexts/delivery/domain/sale-offer-follow-up/follow-up-step";
import { SaleTradePhase } from "@/contexts/delivery/domain/sale-offer-follow-up/sale-trade-phase";
import { SentOfferStatus } from "@/contexts/delivery/domain/sale-offer-verification/sent-offer-status";

type Case = [string, SentOfferStatus, SaleTradePhase | undefined, FollowUpStep];

const IN_TIME = false;
const TOO_LATE = true;
const SURELY_GONE = true;
const MAYBE_LISTED = false;
const PASSED = true;
const NOT_PASSED = false;
const UNKNOWN = undefined;
const NOT_TRIED = false;
const TRIED = true;
const ALL_PHASES = [...Object.values(SaleTradePhase), undefined];
const OPEN = [SentOfferStatus.NEEDS_CONFIRMATION, SentOfferStatus.ACTIVE];
const UNEXPECTED_ENDS = [SentOfferStatus.CANCELLED, SentOfferStatus.CLOSED];
const ACTIVE_PHASES = [SaleTradePhase.AWAITING_OFFER, SaleTradePhase.IN_PROGRESS, undefined];

const CASES: Case[] = [
    ...ALL_PHASES.map((phase): Case => ["accepted", SentOfferStatus.ACCEPTED, phase, FollowUpStep.ANNOUNCE_ACCEPTED]),
    ...OPEN.flatMap((status): Case[] => [
        ["open, trade cancelled", status, SaleTradePhase.CANCELLED, FollowUpStep.CANCEL_OFFER],
        ["open, trade timed out", status, SaleTradePhase.TIMED_OUT, FollowUpStep.CANCEL_OFFER],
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

const COMPLETED_CASES: [SentOfferStatus, boolean | undefined, FollowUpStep][] = [
    ...OPEN.flatMap((status): [SentOfferStatus, boolean | undefined, FollowUpStep][] => [
        [status, PASSED, FollowUpStep.CANCEL_OFFER],
        [status, NOT_PASSED, FollowUpStep.WAIT],
        [status, UNKNOWN, FollowUpStep.WAIT],
    ]),
    [SentOfferStatus.ACCEPTED, PASSED, FollowUpStep.ANNOUNCE_ACCEPTED],
    [SentOfferStatus.ACCEPTED, NOT_PASSED, FollowUpStep.ANNOUNCE_ACCEPTED],
    [SentOfferStatus.ACCEPTED, UNKNOWN, FollowUpStep.ANNOUNCE_ACCEPTED],
];

describe("SaleOfferFollowUpPolicy", () => {
    it.each(COMPLETED_CASES)(
        "Should decide, when the trade is completed, the offer %s and the deadline passed is %s, to %s",
        (offerStatus, deadlinePassed, step) => {
            const next = SaleOfferFollowUpPolicy.decide({
                offerStatus,
                tradePhase: SaleTradePhase.COMPLETED,
                tooLateToSend: TOO_LATE,
                tradeSurelyGone: MAYBE_LISTED,
                deadlinePassed,
                cancelTried: NOT_TRIED,
            });

            expect(next).toBe(step);
        },
    );

    it.each(ALL_PHASES)("Should finish our own cancel whose answer was lost, when the trade is %s", (tradePhase) => {
        const next = SaleOfferFollowUpPolicy.decide({
            offerStatus: SentOfferStatus.CANCELLED,
            tradePhase,
            tooLateToSend: TOO_LATE,
            tradeSurelyGone: SURELY_GONE,
            deadlinePassed: PASSED,
            cancelTried: TRIED,
        });

        expect(next).toBe(FollowUpStep.FINISH_CANCEL);
    });

    it("Should not cancel by the deadline alone while the marketplace keeps the trade open", () => {
        const next = SaleOfferFollowUpPolicy.decide({
            offerStatus: SentOfferStatus.ACTIVE,
            tradePhase: SaleTradePhase.IN_PROGRESS,
            tooLateToSend: TOO_LATE,
            tradeSurelyGone: MAYBE_LISTED,
            deadlinePassed: PASSED,
            cancelTried: NOT_TRIED,
        });

        expect(next).toBe(FollowUpStep.WAIT);
    });

    it.each(CASES)("Should decide, when the offer is %s (%s, %s), to %s", (_case, status, phase, step) => {
        const next = SaleOfferFollowUpPolicy.decide({
            offerStatus: status,
            tradePhase: phase,
            tooLateToSend: IN_TIME,
            tradeSurelyGone: SURELY_GONE,
            deadlinePassed: NOT_PASSED,
            cancelTried: NOT_TRIED,
        });

        expect(next).toBe(step);
    });

    it("Should wait for a second miss before cancelling an open offer whose trade is not listed", () => {
        const next = SaleOfferFollowUpPolicy.decide({
            offerStatus: SentOfferStatus.ACTIVE,
            tradePhase: undefined,
            tooLateToSend: IN_TIME,
            tradeSurelyGone: MAYBE_LISTED,
            deadlinePassed: NOT_PASSED,
            cancelTried: NOT_TRIED,
        });

        expect(next).toBe(FollowUpStep.WAIT);
    });

    it("Should not re-send a declined offer once it is too late to send", () => {
        const next = SaleOfferFollowUpPolicy.decide({
            offerStatus: SentOfferStatus.DECLINED,
            tradePhase: SaleTradePhase.AWAITING_OFFER,
            tooLateToSend: TOO_LATE,
            tradeSurelyGone: MAYBE_LISTED,
            deadlinePassed: NOT_PASSED,
            cancelTried: NOT_TRIED,
        });

        expect(next).toBe(FollowUpStep.TOO_LATE_TO_RESEND);
    });

    it("Should still cancel an open offer after the deadline when the trade was cancelled", () => {
        const next = SaleOfferFollowUpPolicy.decide({
            offerStatus: SentOfferStatus.ACTIVE,
            tradePhase: SaleTradePhase.CANCELLED,
            tooLateToSend: TOO_LATE,
            tradeSurelyGone: MAYBE_LISTED,
            deadlinePassed: NOT_PASSED,
            cancelTried: NOT_TRIED,
        });

        expect(next).toBe(FollowUpStep.CANCEL_OFFER);
    });

    it("Should not resume an unconfirmed offer once it is too late to send", () => {
        const next = SaleOfferFollowUpPolicy.decide({
            offerStatus: SentOfferStatus.NEEDS_CONFIRMATION,
            tradePhase: SaleTradePhase.AWAITING_OFFER,
            tooLateToSend: TOO_LATE,
            tradeSurelyGone: MAYBE_LISTED,
            deadlinePassed: NOT_PASSED,
            cancelTried: NOT_TRIED,
        });

        expect(next).toBe(FollowUpStep.WAIT);
    });

    it.each([
        [SaleTradePhase.CANCELLED, UNKNOWN, true],
        [SaleTradePhase.TIMED_OUT, UNKNOWN, true],
        [SaleTradePhase.COMPLETED, PASSED, true],
        [SaleTradePhase.COMPLETED, NOT_PASSED, false],
        [SaleTradePhase.COMPLETED, UNKNOWN, false],
        [SaleTradePhase.IN_PROGRESS, PASSED, false],
        [undefined, PASSED, false],
    ])(
        "Should say, when the trade is %s and the deadline passed is %s, that it is settled: %s",
        (phase, passed, is) => {
            const settled = SaleOfferFollowUpPolicy.isSettled(phase, passed);

            expect(settled).toBe(is);
        },
    );
});
