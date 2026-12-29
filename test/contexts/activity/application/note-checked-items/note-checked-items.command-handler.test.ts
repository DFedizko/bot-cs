import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { START_OF_TEST_MS } from "@/packages/external/clock/clock.fake-adapter";
import { activityAfter } from "../__builders__/activity.builder";
import { ENDS_AT, HOUR, MINUTE, decided, purchase, seen } from "../__builders__/commands.builder";

const DIRECT = { isAuction: false, endsAt: null };
const TWO_MINUTES_LATER = START_OF_TEST_MS + 2 * MINUTE;

let container: Container;

describe("NoteCheckedItemsCommandHandler", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should add up the items of the same minute, wanted or not", async () => {
        const { checked } = await activityAfter(container, seen(40), seen(5), decided({ verdict: "rejected" }));

        expect(checked).toMatchObject([{ count: 46 }]);
    });

    it("Should forget what it checked more than an hour ago", async () => {
        const { checked } = await activityAfter(container, seen(40), seen(7, START_OF_TEST_MS + HOUR + MINUTE));

        expect(checked).toMatchObject([{ count: 7 }]);
    });

    it("Should drop an item approved for a direct purchase that never happened", async () => {
        const { skins } = await activityAfter(container, decided(DIRECT), seen(1, TWO_MINUTES_LATER));

        expect(skins).toEqual([]);
    });

    it("Should keep an item it did buy directly", async () => {
        const { skins } = await activityAfter(
            container,
            decided(DIRECT),
            purchase("bought"),
            seen(1, TWO_MINUTES_LATER),
        );

        expect(skins).toMatchObject([{ step: "bought" }]);
    });

    it("Should drop an auction whose end was never told", async () => {
        const { skins } = await activityAfter(container, decided(), seen(1, ENDS_AT + 11 * MINUTE));

        expect(skins).toEqual([]);
    });
});
