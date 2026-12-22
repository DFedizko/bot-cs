import { AuctionParticipation } from "@/contexts/trading/bidding/domain/auction-participation/auction-participation";
import { ParticipationEndedEvent } from "@/contexts/trading/bidding/domain/auction-participation/events/participation-ended.event";
import { ParticipationEnding } from "@/contexts/trading/bidding/domain/auction-participation/participation-ending";
import { DomainError } from "@/packages/error/domain-error";
import { buildParticipation, PARTICIPATION_ENDS_AT } from "./__builders__/participation.builder";

const LATER_END = PARTICIPATION_ENDS_AT + 10_000;
const LONG_BEFORE_THE_END = PARTICIPATION_ENDS_AT - 60_000;
const JUST_BEFORE_THE_END = PARTICIPATION_ENDS_AT - 1_000;
const UNREADABLE_END = Number.NaN;
const GRACE_MS = 5_000;

const endingsOf = (participation: AuctionParticipation) =>
    participation.pullDomainEvents().map((event) => (event as ParticipationEndedEvent).payload.ending);

describe("AuctionParticipation", () => {
    it("Should create an auction participation", () => {
        const participation = buildParticipation();

        expect(participation.toPrimitives()).toEqual({
            auctionId: 1,
            accountId: 1,
            maxBid: 10100,
            endsAt: PARTICIPATION_ENDS_AT,
        });
    });

    it("Should be the same after being stored and rebuilt", () => {
        const participation = buildParticipation();

        const rebuilt = AuctionParticipation.fromPrimitives(participation.toPrimitives());

        expect(rebuilt.toPrimitives()).toEqual(participation.toPrimitives());
    });

    it("Should reject an end before the epoch", () => {
        expect(() => buildParticipation({ endsAt: -1 })).toThrow(DomainError);
    });

    it("Should follow the auction when a late bid extends it", () => {
        const participation = buildParticipation();

        const extended = participation.extendTo(LATER_END);

        expect([extended, participation.toPrimitives().endsAt]).toEqual([true, LATER_END]);
    });

    it.each([PARTICIPATION_ENDS_AT, LONG_BEFORE_THE_END, UNREADABLE_END])(
        "Should keep its end when told of %p",
        (endsAt) => {
            const participation = buildParticipation();

            const extended = participation.extendTo(endsAt);

            expect([extended, participation.toPrimitives().endsAt]).toEqual([false, PARTICIPATION_ENDS_AT]);
        },
    );

    it.each([
        { now: PARTICIPATION_ENDS_AT + GRACE_MS, over: false },
        { now: PARTICIPATION_ENDS_AT + GRACE_MS + 1, over: true },
    ])("Should be over at $now, past its grace: $over", ({ now, over }) => {
        const participation = buildParticipation();

        const isOver = participation.isOverAt(now, GRACE_MS);

        expect(isOver).toBe(over);
    });

    it.each([ParticipationEnding.WON, ParticipationEnding.LEFT, ParticipationEnding.EXPIRED])(
        "Should record that it ended as %s",
        (ending) => {
            const participation = buildParticipation();

            participation.end(ending, LONG_BEFORE_THE_END);

            expect(endingsOf(participation)).toEqual([ending]);
        },
    );

    it.each([
        { now: LONG_BEFORE_THE_END, ending: ParticipationEnding.CANCELLED },
        { now: JUST_BEFORE_THE_END, ending: ParticipationEnding.CLOSED },
        { now: LATER_END, ending: ParticipationEnding.CLOSED },
    ])("Should take an auction closed at $now as $ending", ({ now, ending }) => {
        const participation = buildParticipation();

        participation.end(ParticipationEnding.CLOSED, now);

        expect(endingsOf(participation)).toEqual([ending]);
    });
});
