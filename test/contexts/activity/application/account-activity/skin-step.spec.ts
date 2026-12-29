import { SkinStep, type StepName } from "@/contexts/activity/application/account-activity/skin-step";
import { START_OF_TEST_MS } from "@/packages/external/clock/clock.fake-adapter";

const NOW = START_OF_TEST_MS;
const LATER = NOW + 1;
const stepOf = (name: StepName, at = NOW): SkinStep => new SkinStep(name, at);

describe("SkinStep", () => {
    describe("Moving a skin forward", () => {
        it.each([
            ["a later stage, even when dated before", stepOf("won", LATER), stepOf("awaiting_offer")],
            ["a newer bid", stepOf("leading"), stepOf("outbid", LATER)],
            ["a further step", stepOf("listed"), stepOf("held")],
            ["a sale that starts again", stepOf("sale_offer_cancelled"), stepOf("listed", LATER)],
        ])("Should follow with %s", (_name, current, next) => {
            const isNext = next.follows(current);

            expect(isNext).toBe(true);
        });

        it.each([
            ["an earlier stage", stepOf("offer_accepted"), stepOf("outbid", LATER)],
            ["an older bid", stepOf("leading", LATER), stepOf("outbid")],
            ["an earlier step told late", stepOf("held"), stepOf("sale_accepted", LATER)],
        ])("Should not follow with %s", (_name, current, next) => {
            const isNext = next.follows(current);

            expect(isNext).toBe(false);
        });
    });

    describe("Arriving after the end", () => {
        it.each([
            ["a bid after the auction was lost", stepOf("lost"), stepOf("outbid", LATER), true],
            ["a purchase after the auction was called lost", stepOf("lost"), stepOf("awaiting_offer"), false],
            ["another ending of the same stage", stepOf("listing_cancelled"), stepOf("credited"), false],
            ["a new listing after a cancelled one", stepOf("listing_cancelled"), stepOf("listed", LATER), false],
            ["a new buyer after a cancelled sale", stepOf("listing_cancelled"), stepOf("buyer_found", LATER), false],
            [
                "the sale's offer cancelled after it",
                stepOf("listing_cancelled"),
                stepOf("sale_offer_cancelled", LATER),
                true,
            ],
            ["the old listing after it was cancelled", stepOf("listing_cancelled"), stepOf("listed"), true],
        ])("Should judge %s", (_name, ending, step, expected) => {
            const isLate = step.isLateAfter(ending);

            expect(isLate).toBe(expected);
        });
    });
});
