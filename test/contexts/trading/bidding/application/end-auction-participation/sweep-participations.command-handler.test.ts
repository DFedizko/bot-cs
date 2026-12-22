import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { logged } from "@/__builders__/logged.builder";
import type { ClockFakeAdapter } from "@/packages/external/clock/clock.fake-adapter";
import { BIDDING_LOG_EVENTS } from "@/contexts/trading/bidding/application/bidding.log-events";
import { SweepParticipationsCommand } from "@/contexts/trading/bidding/application/end-auction-participation/sweep-participations.command";
import { SweepParticipationsCommandHandler } from "@/contexts/trading/bidding/application/end-auction-participation/sweep-participations.command-handler";
import { ParticipationEnding } from "@/contexts/trading/bidding/domain/auction-participation/participation-ending";
import {
    AUCTION_PARTICIPATION_REPO,
    BIDDING_CLOCK,
    SWEEP_PARTICIPATIONS_HANDLER,
} from "@/contexts/trading/bidding/external/di/bidding.identifiers";
import {
    AUCTION_LENGTH_MS,
    buildParticipation,
    PARTICIPATION_ENDS_AT,
} from "../../domain/auction-participation/__builders__/participation.builder";

const STALE_AUCTION_ID = 1;
const LIVE_AUCTION_ID = 2;
const { GRACE_MS } = SweepParticipationsCommandHandler;

const sweepAfter = async (elapsedMs: number) => {
    (container.get(BIDDING_CLOCK) as ClockFakeAdapter).advance(elapsedMs);
    await container.get(SWEEP_PARTICIPATIONS_HANDLER).handle(new SweepParticipationsCommand());
};
const remaining = async () =>
    (await container.get(AUCTION_PARTICIPATION_REPO).findAll()).map((participation) => participation.getId());

let container: Container;

describe("SweepParticipationsCommandHandler", () => {
    beforeEach(async () => {
        container = testContainer();
        const extended = { auctionId: LIVE_AUCTION_ID, endsAt: PARTICIPATION_ENDS_AT + AUCTION_LENGTH_MS };
        await container.get(AUCTION_PARTICIPATION_REPO).save(buildParticipation({ auctionId: STALE_AUCTION_ID }));
        await container.get(AUCTION_PARTICIPATION_REPO).save(buildParticipation(extended));
    });

    it("Should end only the participations whose auction ended longer ago than the grace", async () => {
        await sweepAfter(AUCTION_LENGTH_MS + GRACE_MS + 1);

        expect(await remaining()).toEqual([LIVE_AUCTION_ID]);
    });

    it("Should wait for the grace, since a late bid may have extended the auction", async () => {
        await sweepAfter(AUCTION_LENGTH_MS + GRACE_MS);

        expect(await remaining()).toEqual([STALE_AUCTION_ID, LIVE_AUCTION_ID]);
    });

    it("Should log a swept participation as expired", async () => {
        await sweepAfter(AUCTION_LENGTH_MS + GRACE_MS + 1);

        expect(logged(container).entriesOf(BIDDING_LOG_EVENTS.PARTICIPATION_ENDED)[0]?.fields).toMatchObject({
            depositId: STALE_AUCTION_ID,
            ending: ParticipationEnding.EXPIRED,
        });
    });
});
