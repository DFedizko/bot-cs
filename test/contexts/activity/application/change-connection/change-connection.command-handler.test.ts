import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { START_OF_TEST_MS } from "@/packages/external/clock/clock.fake-adapter";
import { activityAfter, toldEntries, happen } from "../__builders__/activity.builder";
import { LATER, connection } from "../__builders__/commands.builder";

let container: Container;

describe("ChangeConnectionCommandHandler", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should keep since when the connection is lost while it tries again", async () => {
        const { connection: known } = await activityAfter(
            container,
            connection(false),
            connection(false, { at: LATER, attempt: 2 }),
        );

        expect(known).toEqual({ isConnected: false, since: START_OF_TEST_MS, attempt: 2 });
    });

    it("Should tell when the marketplace is back", async () => {
        await happen(container, connection(false), connection(true, { at: LATER }));

        expect(toldEntries(container)).toMatchObject([{ kind: "offline" }, { kind: "online", at: LATER }]);
    });
});
