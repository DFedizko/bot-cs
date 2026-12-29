import type { Container } from "inversify";
import { logged } from "@/__builders__/logged.builder";
import { testContainer } from "@/__builders__/test-container.builder";
import { ACTIVITY_LOG_EVENTS } from "@/contexts/activity/application/activity.log-events";
import { ItemsSeenEvent } from "@/contexts/shared-kernel/events/items-seen.event";
import { START_OF_TEST_MS } from "@/packages/external/clock/clock.fake-adapter";
import { COMMAND_BUS } from "@/packages/external/di/packages.identifiers";
import { announce, toldEntries } from "./__builders__/activity.builder";
import { ACCOUNT_ID } from "./__builders__/commands.builder";

const SEEN = { accountId: ACCOUNT_ID, count: 3, latestName: "An item", at: START_OF_TEST_MS };

let container: Container;

describe("ActivityListener", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should have the fact told by the time the event was published", async () => {
        await announce(container, new ItemsSeenEvent(SEEN));

        expect(toldEntries(container)).toEqual([{ kind: "seen", ...SEEN }]);
    });

    it("Should log a fact it couldn't tell and never fail the bot", async () => {
        jest.spyOn(container.get(COMMAND_BUS), "dispatch").mockRejectedValue(new Error("the page is broken"));

        await announce(container, new ItemsSeenEvent(SEEN));

        expect(logged(container).entriesOf(ACTIVITY_LOG_EVENTS.EVENT_NOT_SHOWN)).toHaveLength(1);
    });
});
