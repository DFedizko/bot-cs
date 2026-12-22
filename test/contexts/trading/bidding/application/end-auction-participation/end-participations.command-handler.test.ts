import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { logged } from "@/__builders__/logged.builder";
import { EVENT_BUS } from "@/packages/external/di/packages.identifiers";
import { BIDDING_LOG_EVENTS } from "@/contexts/trading/bidding/application/bidding.log-events";
import { EndParticipationsCommand } from "@/contexts/trading/bidding/application/end-auction-participation/end-participations.command";
import { ParticipationEndedEvent } from "@/contexts/trading/bidding/domain/auction-participation/events/participation-ended.event";
import { ParticipationEnding } from "@/contexts/trading/bidding/domain/auction-participation/participation-ending";
import {
    AUCTION_JOURNAL,
    AUCTION_PARTICIPATION_REPO,
    END_PARTICIPATIONS_HANDLER,
    PARTICIPATION_DAO,
    PARTICIPATION_REPO_DAO_IMPL,
} from "@/contexts/trading/bidding/external/di/bidding.identifiers";
import { buildParticipation } from "../../domain/auction-participation/__builders__/participation.builder";

const AUCTION_ID = 1;
const OTHER_AUCTION_ID = 2;
const UNKNOWN_AUCTION_ID = 3;
const ENDINGS = [ParticipationEnding.WON, ParticipationEnding.LEFT, ParticipationEnding.EXPIRED];

const end = (auctionIds: number[], ending = ParticipationEnding.WON) =>
    container.get(END_PARTICIPATIONS_HANDLER).handle(new EndParticipationsCommand(auctionIds, ending));
const remaining = async () => ({
    memory: (await container.get(AUCTION_PARTICIPATION_REPO).findAll()).map((left) => left.getId()),
    stored: (await container.get(PARTICIPATION_DAO).findAll()).map((row) => row.auctionId),
});

let container: Container;

describe("EndParticipationsCommandHandler", () => {
    beforeEach(async () => {
        container = testContainer();
        await container.get(AUCTION_PARTICIPATION_REPO).save(buildParticipation({ auctionId: AUCTION_ID }));
        await container.get(AUCTION_PARTICIPATION_REPO).save(buildParticipation({ auctionId: OTHER_AUCTION_ID }));
    });

    it.each(ENDINGS)("Should forget a participation %s, in memory and in the database", async (ending) => {
        await end([AUCTION_ID], ending);

        expect(await remaining()).toEqual({ memory: [OTHER_AUCTION_ID], stored: [OTHER_AUCTION_ID] });
    });

    it("Should leave nothing behind once every auction ended", async () => {
        await end([AUCTION_ID, OTHER_AUCTION_ID, UNKNOWN_AUCTION_ID], ParticipationEnding.CLOSED);

        expect(await remaining()).toEqual({ memory: [], stored: [] });
    });

    it("Should publish and log how the participation ended", async () => {
        const publishSpy = jest.spyOn(container.get(EVENT_BUS), "publish");

        await end([AUCTION_ID]);

        expect(publishSpy.mock.calls.flatMap(([events]) => events)).toEqual([expect.any(ParticipationEndedEvent)]);
        expect(logged(container).entriesOf(BIDDING_LOG_EVENTS.PARTICIPATION_ENDED)).toEqual([
            {
                level: "info",
                event: BIDDING_LOG_EVENTS.PARTICIPATION_ENDED,
                fields: { depositId: AUCTION_ID, accountId: 1, ending: ParticipationEnding.WON },
            },
        ]);
    });

    it("Should still publish the end, and log the failure, when the database can't forget it", async () => {
        const failure = new Error("database is locked");
        jest.spyOn(container.get(PARTICIPATION_REPO_DAO_IMPL), "removeByAuctionId").mockRejectedValue(failure);
        const publishSpy = jest.spyOn(container.get(EVENT_BUS), "publish");

        await end([AUCTION_ID]);

        expect(publishSpy.mock.calls.flatMap(([events]) => events)).toEqual([expect.any(ParticipationEndedEvent)]);
        expect(logged(container).entriesOf(BIDDING_LOG_EVENTS.PARTICIPATION_UNREMOVED)).toHaveLength(1);
    });

    it("Should do nothing for an auction the bot doesn't take part in", async () => {
        const publishSpy = jest.spyOn(container.get(EVENT_BUS), "publish");

        await end([UNKNOWN_AUCTION_ID]);

        expect(publishSpy).not.toHaveBeenCalled();
    });

    it("Should tell the journal that an auction closed long before its end was cancelled", async () => {
        const cancelledSpy = jest.spyOn(container.get(AUCTION_JOURNAL), "cancelled");

        await end([AUCTION_ID], ParticipationEnding.CLOSED);

        expect(cancelledSpy).toHaveBeenCalledWith(AUCTION_ID);
    });
});
