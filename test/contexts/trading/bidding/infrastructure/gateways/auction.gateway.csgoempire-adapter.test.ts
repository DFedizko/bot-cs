import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { AUCTION_GATEWAY, CSGOEMPIRE_AUCTION_HTTP } from "@/contexts/trading/bidding/external/di/bidding.identifiers";
import { BidRejectedError } from "@/contexts/trading/bidding/application/place-bid/bid-rejected.error";
import { BidAlreadyPlacedError } from "@/contexts/trading/bidding/application/place-bid/bid-already-placed.error";
import {
    placeBidAlreadyPlaced,
    placeBidLockTimeout,
    placeBidWithoutInvoice,
} from "@/contexts/trading/bidding/external/http/csgoempire/__mocks__/place-bid.mock";
import { BidPostponedError } from "@/contexts/trading/bidding/application/place-bid/bid-postponed.error";
import { PostponeReason } from "@/contexts/trading/bidding/application/place-bid/bid-retries";
import { BidOutcomeUnknownError } from "@/contexts/trading/bidding/application/place-bid/bid-outcome-unknown.error";
import { HttpError } from "@/packages/infrastructure/http/errors/http.error";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { auctions } from "@/contexts/trading/bidding/external/http/csgoempire/__mocks__/auctions.mock";
import {
    CsgoempireAuctionHttpFakeAdapter,
    type PlaceBidFailure,
} from "@/contexts/trading/bidding/external/http/csgoempire/csgoempire-auction.http.fake-adapter";

const AUCTION_ID = 11204;
const UNKNOWN_AUCTION_ID = 999999;
const BID_VALUE = 230;
const USER_ID = 900004;
const MS_PER_SECOND = 1000;

let container: Container;

const failingWith = (bidFailure: PlaceBidFailure): void => {
    container
        .rebind(CSGOEMPIRE_AUCTION_HTTP)
        .toConstantValue(new CsgoempireAuctionHttpFakeAdapter(undefined, { bidFailure }));
};

const { data: alreadyPlaced } = placeBidAlreadyPlaced;
const refusingWith = (responseBody: unknown): void => {
    jest.spyOn(container.get(CSGOEMPIRE_AUCTION_HTTP), "placeBid").mockRejectedValue(
        new HttpError({ status: HttpStatus.BAD_REQUEST, responseBody }),
    );
};
const placeRefusedBid = () =>
    container
        .get(AUCTION_GATEWAY)
        .placeBid(AUCTION_ID, BID_VALUE)
        .catch((error: unknown) => error);

describe("AuctionGatewayCsgoempireAdapter", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should return the auction with the placed bid", async () => {
        container
            .rebind(CSGOEMPIRE_AUCTION_HTTP)
            .toConstantValue(new CsgoempireAuctionHttpFakeAdapter(undefined, { userId: USER_ID }));

        const auction = await container.get(AUCTION_GATEWAY).placeBid(AUCTION_ID, BID_VALUE);

        expect(auction).toMatchObject({ id: AUCTION_ID, highestBid: BID_VALUE, bidderId: USER_ID });
    });

    it("Should return the placed bid even when CSGOEmpire's reply has no invoice", async () => {
        jest.spyOn(container.get(CSGOEMPIRE_AUCTION_HTTP), "placeBid").mockResolvedValue(placeBidWithoutInvoice);

        const auction = await container.get(AUCTION_GATEWAY).placeBid(AUCTION_ID, BID_VALUE);

        expect([auction.id, auction.invoiceId]).toEqual([placeBidWithoutInvoice.auction_data.id, undefined]);
    });

    it("Should read the auction's end time, which CSGOEmpire gives in seconds", async () => {
        const [auction] = await container.get(AUCTION_GATEWAY).getActiveAuctions();

        expect(auction?.endsAt).toEqual(new Date(auctions.active_auctions[0].auction_ends_at * MS_PER_SECOND));
    });

    it("Should read the item's name of an active auction", async () => {
        const [auction] = await container.get(AUCTION_GATEWAY).getActiveAuctions();

        expect(auction?.itemName).toBe(auctions.active_auctions[0].market_name);
    });

    it("Should reject the bid when CSGOEmpire answers a bad request", async () => {
        const placing = container.get(AUCTION_GATEWAY).placeBid(UNKNOWN_AUCTION_ID, BID_VALUE);

        await expect(placing).rejects.toBeInstanceOf(BidRejectedError);
    });

    it("Should postpone the bid when CSGOEmpire rate limits it", async () => {
        failingWith("rate-limited");

        const refusal = await placeRefusedBid();

        expect(refusal).toBeInstanceOf(BidPostponedError);
        expect(refusal).toMatchObject({ postponeReason: PostponeReason.BLOCKED });
    });

    it("Should postpone the bid when CSGOEmpire can't lock the item", async () => {
        refusingWith(placeBidLockTimeout);

        const refusal = await placeRefusedBid();

        expect(refusal).toBeInstanceOf(BidPostponedError);
        expect(refusal).toMatchObject({ postponeReason: PostponeReason.LOCKED });
    });

    it("Should tell the next valid bid when someone bid first", async () => {
        refusingWith(placeBidAlreadyPlaced);

        const refusal = await placeRefusedBid();

        expect(refusal).toBeInstanceOf(BidAlreadyPlacedError);
        expect(refusal).toMatchObject({ nextBid: alreadyPlaced.next_bid });
    });

    it.each([
        ["no body", undefined],
        ["a text body", "Bad Request"],
        ["an empty body", {}],
        ["no data", { ...placeBidAlreadyPlaced, data: null }],
        ["another reason", { ...placeBidAlreadyPlaced, data: { ...alreadyPlaced, error_key: "auction_ended" } }],
        ["no next bid", { ...placeBidAlreadyPlaced, data: { error_key: alreadyPlaced.error_key } }],
        ["a text next bid", { ...placeBidAlreadyPlaced, data: { ...alreadyPlaced, next_bid: "2441" } }],
        ["a fractional next bid", { ...placeBidAlreadyPlaced, data: { ...alreadyPlaced, next_bid: 2441.5 } }],
        [
            "a next bid no higher than ours",
            { ...placeBidAlreadyPlaced, data: { ...alreadyPlaced, next_bid: BID_VALUE } },
        ],
    ])("Should plainly reject a bid refused with %s", async (_, responseBody) => {
        refusingWith(responseBody);

        const refusal = await placeRefusedBid();

        expect([refusal instanceof BidRejectedError, refusal instanceof BidAlreadyPlacedError]).toEqual([true, false]);
    });

    it("Should report an unknown outcome when CSGOEmpire fails with a server error", async () => {
        failingWith("server-error");

        const placing = container.get(AUCTION_GATEWAY).placeBid(AUCTION_ID, BID_VALUE);

        await expect(placing).rejects.toBeInstanceOf(BidOutcomeUnknownError);
    });

    it("Should report an unknown outcome when the response is lost", async () => {
        failingWith("lost-response");

        const placing = container.get(AUCTION_GATEWAY).placeBid(AUCTION_ID, BID_VALUE);

        await expect(placing).rejects.toBeInstanceOf(BidOutcomeUnknownError);
    });

    it("Should report an unknown outcome for an error that isn't an HTTP answer", async () => {
        jest.spyOn(container.get(CSGOEMPIRE_AUCTION_HTTP), "placeBid").mockRejectedValue(new Error());

        const placing = container.get(AUCTION_GATEWAY).placeBid(AUCTION_ID, BID_VALUE);

        await expect(placing).rejects.toBeInstanceOf(BidOutcomeUnknownError);
    });

    it("Should report an unknown outcome for an undocumented client error", async () => {
        jest.spyOn(container.get(CSGOEMPIRE_AUCTION_HTTP), "placeBid").mockRejectedValue(
            new HttpError({ status: HttpStatus.CONFLICT }),
        );

        const placing = container.get(AUCTION_GATEWAY).placeBid(AUCTION_ID, BID_VALUE);

        await expect(placing).rejects.toBeInstanceOf(BidOutcomeUnknownError);
    });
});
