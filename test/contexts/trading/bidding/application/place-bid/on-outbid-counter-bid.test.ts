import type { Container } from "inversify";
import { outbidEvent } from "../track-auction-update/__mocks__/outbid.event.mock";
import type { PlaceBidCommand } from "@/contexts/trading/bidding/application/place-bid/place-bid.command";
import { BidIncrementer } from "@/contexts/trading/bidding/domain/bid-incrementer";
import { buildParticipation } from "../../domain/auction-participation/__builders__/participation.builder";
import { AuctionId } from "@/contexts/trading/bidding/domain/auction-participation/auction-id";
import { EndParticipationsCommand } from "@/contexts/trading/bidding/application/end-auction-participation/end-participations.command";
import { ParticipationEnding } from "@/contexts/trading/bidding/domain/auction-participation/participation-ending";
import { testContainer } from "@/__builders__/test-container.builder";
import { COMMAND_BUS } from "@/packages/external/di/packages.identifiers";
import { logged } from "@/__builders__/logged.builder";
import { BIDDING_LOG_EVENTS } from "@/contexts/trading/bidding/application/bidding.log-events";
import {
    AUCTION_JOURNAL,
    AUCTION_PARTICIPATION_REPO,
    ON_OUTBID,
} from "@/contexts/trading/bidding/external/di/bidding.identifiers";

const COVERING_MAX_BID = 3766;
const LOW_MAX_BID = 3765;
const LEFT_REASON = "next_bid_above_max";

let container: Container;

describe("OnOutbidCounterBid", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should dispatch a command to place a bid on outbid", async () => {
        const outbid = outbidEvent();
        const auctionParticipationRepo = container.get(AUCTION_PARTICIPATION_REPO);
        await auctionParticipationRepo.save(
            buildParticipation({
                auctionId: outbid.payload.auctionId,
                accountId: 2,
                maxBid: 3766,
            }),
        );
        const auctionParticipationFindSpy = jest.spyOn(auctionParticipationRepo, "findByAuctionId");
        const dispatchSpy = jest.spyOn(container.get(COMMAND_BUS), "dispatch").mockResolvedValue();

        await container.get(ON_OUTBID).on(outbid);

        const [placeBidCommand] = dispatchSpy.mock.calls[0] as [PlaceBidCommand];
        expect(auctionParticipationFindSpy).toHaveBeenLastCalledWith(new AuctionId(outbid.payload.auctionId));
        expect(dispatchSpy).toHaveBeenCalledTimes(1);
        expect(placeBidCommand.auctionId).toBe(outbid.payload.auctionId);
        expect(placeBidCommand.accountId).toBe(outbid.payload.accountId);
        expect(placeBidCommand.bidValue).toBe(BidIncrementer.nextFor(outbid.payload.value));
    });
    it("Shouldn't counter bid when no one auction participation was found", async () => {
        const outbid = outbidEvent();
        const dispatchSpy = jest.spyOn(container.get(COMMAND_BUS), "dispatch").mockResolvedValue();

        await container.get(ON_OUTBID).on(outbid);

        expect(logged(container).entriesOf(BIDDING_LOG_EVENTS.AUCTION_UNTRACKED)).toEqual([
            {
                level: "warn",
                event: BIDDING_LOG_EVENTS.AUCTION_UNTRACKED,
                fields: { depositId: outbid.payload.auctionId },
            },
        ]);
        expect(dispatchSpy).not.toHaveBeenCalled();
    });
    it("Shouldn't counter bid when the next bid value is less than the maximum bid value and dispatch a leave auction command", async () => {
        const outbid = outbidEvent({ bidValue: 3766 });
        await container.get(AUCTION_PARTICIPATION_REPO).save(
            buildParticipation({
                auctionId: outbid.payload.auctionId,
                accountId: 2,
                maxBid: 3765,
            }),
        );
        const dispatchSpy = jest.spyOn(container.get(COMMAND_BUS), "dispatch").mockResolvedValue();

        await container.get(ON_OUTBID).on(outbid);

        expect(dispatchSpy.mock.calls).toEqual([
            [new EndParticipationsCommand([outbid.payload.auctionId], ParticipationEnding.LEFT)],
        ]);
    });
    describe("Logging", () => {
        const participate = async (maxBid: number) => {
            await container
                .get(AUCTION_PARTICIPATION_REPO)
                .save(buildParticipation({ auctionId: outbidEvent().payload.auctionId, accountId: 2, maxBid }));
            jest.spyOn(container.get(COMMAND_BUS), "dispatch").mockResolvedValue();
        };

        it("Should log the counter bid at info with the rival bid, our next bid and max bid", async () => {
            await participate(COVERING_MAX_BID);
            const outbid = outbidEvent();

            await container.get(ON_OUTBID).on(outbid);

            expect(logged(container).entriesOf(BIDDING_LOG_EVENTS.AUCTION_COUNTER_BID)).toEqual([
                {
                    level: "info",
                    event: BIDDING_LOG_EVENTS.AUCTION_COUNTER_BID,
                    fields: {
                        depositId: outbid.payload.auctionId,
                        rivalBid: outbid.payload.value,
                        nextBid: BidIncrementer.nextFor(outbid.payload.value),
                        maxBid: COVERING_MAX_BID,
                    },
                },
            ]);
        });

        it("Should log why it left the auction", async () => {
            await participate(LOW_MAX_BID);
            const outbid = outbidEvent({ bidValue: LOW_MAX_BID + 1 });

            await container.get(ON_OUTBID).on(outbid);

            expect(logged(container).entriesOf(BIDDING_LOG_EVENTS.AUCTION_LEFT)).toEqual([
                {
                    level: "info",
                    event: BIDDING_LOG_EVENTS.AUCTION_LEFT,
                    fields: {
                        depositId: outbid.payload.auctionId,
                        reason: LEFT_REASON,
                        rivalBid: LOW_MAX_BID + 1,
                        nextBid: BidIncrementer.nextFor(LOW_MAX_BID + 1),
                        maxBid: LOW_MAX_BID,
                    },
                },
            ]);
        });

        it("Should close the journal of the auction it left", async () => {
            await participate(LOW_MAX_BID);
            const leftSpy = jest.spyOn(container.get(AUCTION_JOURNAL), "left");
            const outbid = outbidEvent({ bidValue: LOW_MAX_BID + 1 });

            await container.get(ON_OUTBID).on(outbid);

            expect(leftSpy).toHaveBeenCalledWith(outbid.payload.auctionId, LEFT_REASON);
        });
    });
});
