import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { AccountId } from "@/contexts/shared-kernel/domain/account-id";
import { BiddingPauseChangedEvent } from "@/contexts/shared-kernel/events/bidding-pause-changed.event";
import { collectAnnounced } from "@/contexts/trading/bidding/__builders__/announced.builder";
import { AnnouncePauseCommand } from "@/contexts/trading/bidding/application/announce-pause/announce-pause.command";
import { BiddingPause } from "@/contexts/trading/bidding/domain/bidding-pause/bidding-pause";
import {
    ANNOUNCE_PAUSE_HANDLER,
    BIDDING_PAUSE_REPOSITORY,
} from "@/contexts/trading/bidding/external/di/bidding.identifiers";
import { START_OF_TEST_MS } from "@/packages/external/clock/clock.fake-adapter";

const ACCOUNT_ID = 1;
const PAUSED_AT = START_OF_TEST_MS - 60_000;

const announce = () => container.get(ANNOUNCE_PAUSE_HANDLER).handle(new AnnouncePauseCommand(ACCOUNT_ID));
const isLeftAs = (pause: BiddingPause) =>
    jest.spyOn(container.get(BIDDING_PAUSE_REPOSITORY), "findByAccountId").mockReturnValue(pause);

let container: Container;

describe("AnnouncePauseCommandHandler", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should announce a pause that comes from before the start, at the moment it began", async () => {
        await container
            .get(BIDDING_PAUSE_REPOSITORY)
            .save(new AccountId(ACCOUNT_ID), BiddingPause.startedAt(PAUSED_AT));
        const events = collectAnnounced(container, BiddingPauseChangedEvent.EVENT_NAME);

        await announce();

        expect(events).toEqual([{ accountId: ACCOUNT_ID, paused: true, since: PAUSED_AT, at: PAUSED_AT }]);
    });

    it("Should announce now a pause it doesn't know since when", async () => {
        isLeftAs(BiddingPause.unknown());
        const events = collectAnnounced(container, BiddingPauseChangedEvent.EVENT_NAME);

        await announce();

        expect(events).toEqual([{ accountId: ACCOUNT_ID, paused: true, since: null, at: START_OF_TEST_MS }]);
    });

    it("Should announce nothing when bidding isn't paused", async () => {
        const events = collectAnnounced(container, BiddingPauseChangedEvent.EVENT_NAME);

        await announce();

        expect(events).toEqual([]);
    });
});
