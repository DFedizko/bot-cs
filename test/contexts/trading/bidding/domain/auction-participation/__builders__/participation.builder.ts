import { AuctionParticipation } from "@/contexts/trading/bidding/domain/auction-participation/auction-participation";
import { START_OF_TEST_MS } from "@/packages/external/clock/clock.fake-adapter";

type ParticipationOverrides = { auctionId?: number; accountId?: number; maxBid?: number; endsAt?: number };

export const AUCTION_LENGTH_MS = 180_000;
export const PARTICIPATION_ENDS_AT = START_OF_TEST_MS + AUCTION_LENGTH_MS;

export const buildParticipation = (overrides: ParticipationOverrides = {}): AuctionParticipation =>
    AuctionParticipation.create({
        auctionId: 1,
        accountId: 1,
        maxBid: 10100,
        endsAt: PARTICIPATION_ENDS_AT,
        ...overrides,
    });
