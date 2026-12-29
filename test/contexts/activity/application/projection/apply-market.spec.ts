import type { ConnectionEntry } from "@/contexts/activity/application/activity-entry";
import { START_OF_TEST_MS } from "@/packages/external/clock/clock.fake-adapter";
import { ACCOUNT_ID, decided, ENDS_AT, HOUR, LATER, MINUTE, seen, trade } from "../__builders__/entries.builder";
import { stateAfter } from "../__builders__/state.builder";

const DIRECT = { isAuction: false, endsAt: null };
const TWO_MINUTES_LATER = START_OF_TEST_MS + 2 * MINUTE;

const offline = (at: number, attempt: number | null): ConnectionEntry => ({
    kind: "offline",
    accountId: ACCOUNT_ID,
    at,
    attempt,
});

describe("Applying what the marketplace shows", () => {
    describe("Counting the checked items", () => {
        it("Should add up the items of the same minute, wanted or not", () => {
            const { checked } = stateAfter(seen(40), seen(5), decided({ kind: "rejected" }));

            expect(checked).toMatchObject([{ count: 46 }]);
        });

        it("Should forget what it checked more than an hour ago", () => {
            const { checked } = stateAfter(seen(40), seen(7, START_OF_TEST_MS + HOUR + MINUTE));

            expect(checked).toMatchObject([{ count: 7 }]);
        });
    });

    describe("Dropping the cards nothing will end", () => {
        it("Should drop an item approved for a direct purchase that never happened", () => {
            const { skins } = stateAfter(decided(DIRECT), seen(1, TWO_MINUTES_LATER));

            expect(skins).toEqual([]);
        });

        it("Should keep an item it did buy directly", () => {
            const { skins } = stateAfter(decided(DIRECT), trade("bought"), seen(1, TWO_MINUTES_LATER));

            expect(skins).toMatchObject([{ step: "bought" }]);
        });

        it("Should drop an auction whose end was never told", () => {
            const { skins } = stateAfter(decided(), seen(1, ENDS_AT + 11 * MINUTE));

            expect(skins).toEqual([]);
        });
    });

    it("Should keep since when the connection is lost while it tries again", () => {
        const { connection } = stateAfter(offline(START_OF_TEST_MS, null), offline(LATER, 2));

        expect(connection).toEqual({ isConnected: false, since: START_OF_TEST_MS, attempt: 2 });
    });
});
