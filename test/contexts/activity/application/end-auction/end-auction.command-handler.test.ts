import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { activityAfter } from "../__builders__/activity.builder";
import { ITEM_ID, RIVAL_BID, decided, ended, followed } from "../__builders__/commands.builder";

const FINISHED_LIMIT = 30;
const manyItems = (count: number): string[] => Array.from({ length: count }, (_, index) => `item-${index}`);

let container: Container;

describe("EndAuctionCommandHandler", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it.each(["lost", "left", "not_joined"] as const)("Should finish an auction that ended as %s", async (kind) => {
        const { skins, finished } = await activityAfter(container, decided(), ended(kind));

        expect(skins).toEqual([]);
        expect(finished).toMatchObject([{ itemId: ITEM_ID, result: kind }]);
    });

    it("Should keep a won item in progress", async () => {
        const { skins } = await activityAfter(container, decided(), ended("won"));

        expect(skins).toMatchObject([{ stage: "receiving", step: "won" }]);
    });

    it("Should not open a finished item again when a bid arrives late", async () => {
        const { skins } = await activityAfter(container, decided(), ended("lost"), followed("other", RIVAL_BID));

        expect(skins).toEqual([]);
    });

    it("Should keep a limited number of finished skins", async () => {
        const losses = manyItems(FINISHED_LIMIT + 1).map((itemId) => ended("lost", { itemId }));

        const { finished } = await activityAfter(container, ...losses);

        expect(finished).toHaveLength(FINISHED_LIMIT);
    });
});
