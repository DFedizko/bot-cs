import { BiddingPause } from "@/contexts/trading/bidding/domain/bidding-pause/bidding-pause";

const PAUSED_AT = 1_740_000_000_000;
const LATER = PAUSED_AT + 60_000;

describe("BiddingPause", () => {
    it("Should be paused since the moment it is paused", () => {
        const pause = BiddingPause.none().switchTo(true, PAUSED_AT);

        expect([pause.isActive(), pause.getValue()]).toEqual([true, { paused: true, since: PAUSED_AT }]);
    });

    it("Should keep its first moment when it is paused twice", () => {
        const pause = BiddingPause.startedAt(PAUSED_AT).switchTo(true, LATER);

        expect(pause.getValue()).toEqual({ paused: true, since: PAUSED_AT });
    });

    it("Should end when it is resumed", () => {
        const pause = BiddingPause.startedAt(PAUSED_AT).switchTo(false, LATER);

        expect([pause.isActive(), pause.getValue()]).toEqual([false, { paused: false, since: null }]);
    });

    it("Should change nothing when bidding that isn't paused is resumed", () => {
        const pause = BiddingPause.none().switchTo(false, LATER);

        expect(pause.equals(BiddingPause.none())).toBe(true);
    });

    describe("When the saved state is unknown", () => {
        it("Should be paused without saying since when", () => {
            const pause = BiddingPause.unknown();

            expect([pause.isActive(), pause.getValue()]).toEqual([true, { paused: true, since: null }]);
        });

        it.each([true, false])("Should be different once the user switches it to %p", (paused) => {
            const pause = BiddingPause.unknown().switchTo(paused, LATER);

            expect(pause.equals(BiddingPause.unknown())).toBe(false);
        });
    });
});
