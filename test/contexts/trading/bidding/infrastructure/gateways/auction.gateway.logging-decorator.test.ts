import type { BidRefusal } from "@/contexts/shared-kernel/events/bid-answered.event";
import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { logged } from "@/__builders__/logged.builder";
import { BIDDING_LOG_EVENTS } from "@/contexts/trading/bidding/application/bidding.log-events";
import {
    AUCTION_GATEWAY,
    AUCTION_JOURNAL,
    CSGOEMPIRE_AUCTION_HTTP,
} from "@/contexts/trading/bidding/external/di/bidding.identifiers";
import { CsgoempireAuctionHttpFakeAdapter } from "@/contexts/trading/bidding/external/http/csgoempire/csgoempire-auction.http.fake-adapter";
import { auctions } from "@/contexts/trading/bidding/external/http/csgoempire/__mocks__/auctions.mock";
import {
    invoice,
    placeBidBadRequest,
} from "@/contexts/trading/bidding/external/http/csgoempire/__mocks__/place-bid.mock";
import { FAKE_ELAPSED_MS } from "@/packages/external/clock/stopwatch.fake-adapter";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { BidRejectedError } from "@/contexts/trading/bidding/application/place-bid/bid-rejected.error";
import { BidOutcomeUnknownError } from "@/contexts/trading/bidding/application/place-bid/bid-outcome-unknown.error";
import type { AuctionGatewayLoggingDecorator } from "@/contexts/trading/bidding/infrastructure/gateways/auction.gateway.logging-decorator";
import {
    LOST_RESPONSE_CODE,
    type PlaceBidFailure,
    type PlaceBidScenario,
} from "@/contexts/trading/bidding/external/http/csgoempire/csgoempire-auction.http.fake-adapter";

const AUCTION_ID = auctions.active_auctions[0].id;
const UNKNOWN_AUCTION_ID = 1;
const BID_VALUE = 1250;
const UNREADABLE_DATE = new Date(Number.NaN);

const withBidFailure = (container: Container, bidFailure: PlaceBidFailure) =>
    container
        .rebind(CSGOEMPIRE_AUCTION_HTTP)
        .toConstantValue(new CsgoempireAuctionHttpFakeAdapter(undefined, { bidFailure }));
const ignoreFailure = () => {};

let container: Container;

describe("AuctionGatewayLoggingDecorator", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should log a placed bid at info with its invoice, value, latency and the auction after it", async () => {
        await container.get(AUCTION_GATEWAY).placeBid(AUCTION_ID, BID_VALUE);

        expect(logged(container).entriesOf(BIDDING_LOG_EVENTS.BID_PLACED)).toEqual([
            {
                level: "info",
                event: BIDDING_LOG_EVENTS.BID_PLACED,
                fields: {
                    depositId: AUCTION_ID,
                    invoiceId: invoice.id,
                    bidValue: BID_VALUE,
                    latencyMs: FAKE_ELAPSED_MS,
                    highestBid: BID_VALUE,
                    bidderId: expect.any(Number),
                    endsAt: expect.any(String),
                },
            },
        ]);
    });

    it("Should return a placed bid even when its end time can't be read", async () => {
        const decorator = container.get(AUCTION_GATEWAY) as AuctionGatewayLoggingDecorator;
        const [auction] = await decorator.getActiveAuctions();
        jest.spyOn(decorator.gateway, "placeBid").mockResolvedValue({ ...auction!, endsAt: UNREADABLE_DATE });

        const placed = await decorator.placeBid(AUCTION_ID, BID_VALUE);

        expect([placed.id, logged(container).entriesOf(BIDDING_LOG_EVENTS.BID_FAILED)]).toEqual([AUCTION_ID, []]);
    });

    it("Should log a refused bid at warn with CSGOEmpire's status and exact response body", async () => {
        await container.get(AUCTION_GATEWAY).placeBid(UNKNOWN_AUCTION_ID, BID_VALUE).catch(ignoreFailure);

        expect(logged(container).entriesOf(BIDDING_LOG_EVENTS.BID_REJECTED)).toEqual([
            {
                level: "warn",
                event: BIDDING_LOG_EVENTS.BID_REJECTED,
                fields: {
                    depositId: UNKNOWN_AUCTION_ID,
                    bidValue: BID_VALUE,
                    latencyMs: FAKE_ELAPSED_MS,
                    status: HttpStatus.BAD_REQUEST,
                    responseBody: placeBidBadRequest,
                },
                error: expect.any(BidRejectedError),
            },
        ]);
    });

    it("Should keep the HTTP error as the cause of a refused bid", async () => {
        const refusal = await container
            .get(AUCTION_GATEWAY)
            .placeBid(UNKNOWN_AUCTION_ID, BID_VALUE)
            .catch((error: unknown) => error);

        expect((refusal as Error).cause).toMatchObject({ responseBody: placeBidBadRequest });
    });

    it("Should log a rate limited bid as refused, with its 429", async () => {
        withBidFailure(container, "rate-limited");

        await container.get(AUCTION_GATEWAY).placeBid(AUCTION_ID, BID_VALUE).catch(ignoreFailure);

        expect(logged(container).entriesOf(BIDDING_LOG_EVENTS.BID_REJECTED)[0].fields).toMatchObject({
            status: HttpStatus.TOO_MANY_REQUESTS,
        });
    });

    it("Should log a bid whose outcome is unknown at error", async () => {
        withBidFailure(container, "lost-response");

        await container.get(AUCTION_GATEWAY).placeBid(AUCTION_ID, BID_VALUE).catch(ignoreFailure);

        expect(logged(container).entriesOf(BIDDING_LOG_EVENTS.BID_FAILED)).toEqual([
            expect.objectContaining({ level: "error", error: expect.any(BidOutcomeUnknownError) }),
        ]);
    });

    it("Should log a bid that got no response with its network error, not a made-up status", async () => {
        withBidFailure(container, "lost-response");

        await container.get(AUCTION_GATEWAY).placeBid(AUCTION_ID, BID_VALUE).catch(ignoreFailure);

        const [failed] = logged(container).entriesOf(BIDDING_LOG_EVENTS.BID_FAILED);
        expect(failed.fields).toMatchObject({ networkError: LOST_RESPONSE_CODE });
        expect(failed.fields).not.toHaveProperty("status");
    });

    it("Should rethrow the failure of the bid", async () => {
        const placing = container.get(AUCTION_GATEWAY).placeBid(UNKNOWN_AUCTION_ID, BID_VALUE);

        await expect(placing).rejects.toBeInstanceOf(BidRejectedError);
    });

    it("Should write each bid in the auction journal", async () => {
        const bidSpy = jest.spyOn(container.get(AUCTION_JOURNAL), "bid");

        await container.get(AUCTION_GATEWAY).placeBid(UNKNOWN_AUCTION_ID, BID_VALUE).catch(ignoreFailure);

        expect(bidSpy).toHaveBeenCalledWith({
            auctionId: UNKNOWN_AUCTION_ID,
            value: BID_VALUE,
            latencyMs: FAKE_ELAPSED_MS,
            outcome: "rejected",
            refusal: "refused",
        });
    });

    it.each<[BidRefusal, PlaceBidScenario]>([
        ["blocked", { bidFailure: "rate-limited" }],
        ["already_placed", { rivalBids: [BID_VALUE + 10] }],
    ])("Should write in the journal that a bid was refused as %s", async (refusal, scenario) => {
        const http = new CsgoempireAuctionHttpFakeAdapter(undefined, scenario);
        container.rebind(CSGOEMPIRE_AUCTION_HTTP).toConstantValue(http);
        const bidSpy = jest.spyOn(container.get(AUCTION_JOURNAL), "bid");

        await container.get(AUCTION_GATEWAY).placeBid(AUCTION_ID, BID_VALUE).catch(ignoreFailure);

        expect(bidSpy).toHaveBeenCalledWith(expect.objectContaining({ outcome: "rejected", refusal }));
    });
});
