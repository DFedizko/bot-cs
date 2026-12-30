import { HttpError } from "@/packages/infrastructure/http/errors/http.error";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { HttpClientAxiosAdapter } from "@/packages/external/http/client/http-client.axios-adapter";
import {
    GONE,
    csgRefusal,
    itemTaken,
    lockTimedOut,
    networkDown,
    rateLimited,
    serverError,
} from "./__mocks__/csg-failures.mock";
import {
    auctionFinished,
    bidAlreadyPlaced,
    buyingRestricted,
    documentedRateLimit,
} from "./__mocks__/csg-refusals.mock";
import { listenTo, lot, LOT_ID, openMarket, OUR_ID, refusalOf, START } from "./__builders__/market.builder";

const BID_PATH = `/trading/deposit/${LOT_ID}/bid`;
const RESTRICTED_MS = 18 * 60_000;
const auctionData = {
    id: LOT_ID,
    above_recommended_price: 0,
    auction_highest_bid: null,
    auction_highest_bidder: null,
    auction_number_of_bids: 0,
    auction_ends_at: START / 1_000,
};

const thrownByTheRealAdapter = async (status: number, body: unknown): Promise<unknown> => {
    const text = typeof body === "string" ? body : JSON.stringify(body);
    const headers = { "content-type": "application/json" };
    const server = Bun.serve({ port: 0, fetch: () => new Response(text, { status, headers }) });
    const failure = await refusalOf(new HttpClientAxiosAdapter(server.url.origin).post(BID_PATH));
    await server.stop(true);
    return failure;
};
const visible = (error: unknown) => {
    const { name, message, code, httpStatus, responseBody, responded } = error as HttpError;
    return { name, message, code, httpStatus, responseBody, responded };
};

describe("CSGOEmpire failures", () => {
    beforeEach(() => {
        jest.useFakeTimers({ now: START });
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    it.each([
        ["bid already placed", HttpStatus.BAD_REQUEST, bidAlreadyPlaced(141)],
        ["restricted account", HttpStatus.BAD_REQUEST, buyingRestricted(RESTRICTED_MS, auctionData)],
        ["auction finished", GONE, auctionFinished()],
        ["documented empty refusal", HttpStatus.BAD_REQUEST, {}],
        ["server error", HttpStatus.INTERNAL_SERVER_ERROR, {}],
        ["rate limit", HttpStatus.TOO_MANY_REQUESTS, documentedRateLimit()],
    ])("Should throw what the real HTTP adapter throws for: %s", async (_, status, body) => {
        const real = await thrownByTheRealAdapter(status, body);

        expect(visible(csgRefusal(status, body))).toEqual(visible(real));
    });

    it("Should throw what the real HTTP adapter throws when nothing answers", async () => {
        const real = (await refusalOf(new HttpClientAxiosAdapter("http://localhost:1").get("/"))) as HttpError;
        const fake = networkDown();

        expect(fake.responded).toBe(real.responded);
        expect(fake.httpStatus).toBe(real.httpStatus);
        expect(typeof real.networkCode()).toBe("string");
        expect(fake.networkCode()).toBe("ENOTFOUND");
    });

    it("Should refuse a bid under the current one with the next bid it accepts", async () => {
        const { market, http } = openMarket();
        market.auctions.list(lot());
        market.auctions.rivalBids(LOT_ID, 1_010);

        const refusal = await refusalOf(http.post(BID_PATH, { body: { bid_value: 1_010 } }));

        expect(refusal).toEqual(csgRefusal(HttpStatus.BAD_REQUEST, bidAlreadyPlaced(1_020)));
    });

    it.each([1, 2] as const)("Should end the message of a late bid with (%i) when a test asks", async (ending) => {
        const { market, http } = openMarket();
        market.auctions.lateBidEnding = ending;
        market.auctions.list(lot());
        market.auctions.rivalBids(LOT_ID, 1_010);

        const refusal = (await refusalOf(http.post(BID_PATH, { body: { bid_value: 1_010 } }))) as HttpError;

        expect(refusal.responseBody).toMatchObject({
            message: `This item has already been bid on for a higher amount (${ending}).`,
            data: { error_key: "bid_already_placed", next_bid: 1_020 },
        });
    });

    it.each([999, 1_001])("Should refuse a first bid of %i that is not the asking price", async (bid_value) => {
        const { market, http } = openMarket();
        market.auctions.list(lot());

        expect(await refusalOf(http.post(BID_PATH, { body: { bid_value } }))).toEqual(
            csgRefusal(HttpStatus.BAD_REQUEST),
        );
    });

    it("Should refuse a bid on a finished auction", async () => {
        const { market, http } = openMarket();
        market.auctions.list(lot());
        jest.advanceTimersByTime(180_000);

        const refusal = await refusalOf(http.post(BID_PATH, { body: { bid_value: 1_000 } }));

        expect(refusal).toEqual(csgRefusal(GONE, auctionFinished()));
    });

    it("Should refuse to sell an item somebody else bought", async () => {
        const { market, http } = openMarket();
        market.auctions.list(lot({ endsAt: null }));
        market.auctions.rivalBuys(LOT_ID);

        expect(await refusalOf(http.post(`/trading/deposit/${LOT_ID}/withdraw`))).toEqual(itemTaken());
    });

    it("Should refuse to sell at once an item that is in a live auction", async () => {
        const { market, http } = openMarket();
        market.auctions.list(lot());

        expect(await refusalOf(http.post(`/trading/deposit/${LOT_ID}/withdraw`))).toEqual(
            csgRefusal(HttpStatus.BAD_REQUEST),
        );
    });

    it("Should refuse every bid of a restricted account until the restriction ends", async () => {
        const { market, account, http } = openMarket();
        market.auctions.list(lot({ endsAt: START + 60 * 60_000 }));
        account.restrictFor(RESTRICTED_MS);

        const refusal = (await refusalOf(http.post(BID_PATH, { body: { bid_value: 1_000 } }))) as HttpError;
        jest.advanceTimersByTime(RESTRICTED_MS);
        await http.post(BID_PATH, { body: { bid_value: 1_000 } });

        expect(refusal.responseBody).toMatchObject({
            message: "You are temporarily restricted from withdrawing or placing bids. Expires: 18 minutes from now.",
            data: { error_key: null, auction_data: { id: LOT_ID, auction_number_of_bids: 0 } },
        });
        expect(market.auctions.bidOf(LOT_ID)).toEqual({ cents: 1_000, bidderId: OUR_ID });
    });

    it("Should fail the next call only, or every call for a while, when a test asks", async () => {
        const { market, http } = openMarket();
        market.failures.failNext(/socket$/, serverError());
        market.failures.failFor(60_000, /trades$/, lockTimedOut());

        expect(await refusalOf(http.get("/metadata/socket"))).toEqual(serverError());
        expect(await refusalOf(http.get("/metadata/socket"))).toBeUndefined();
        expect(await refusalOf(http.get("/trading/user/trades"))).toEqual(lockTimedOut());
        jest.advanceTimersByTime(60_000);
        expect(await refusalOf(http.get("/trading/user/trades"))).toBeUndefined();
    });

    it("Should place a bid whose reply is lost", async () => {
        const { market, account, http } = openMarket();
        listenTo(account, "auction_update");
        market.auctions.list(lot());
        market.failures.loseReplyOf(/bid$/, networkDown());

        expect(await refusalOf(http.post(BID_PATH, { body: { bid_value: 1_000 } }))).toEqual(networkDown());
        expect(market.auctions.bidOf(LOT_ID).bidderId).toBe(OUR_ID);
    });

    it("Should refuse every endpoint for a minute after 120 requests in a minute", async () => {
        const { market, http } = openMarket();
        market.requests.spendTheLimit();

        expect(await refusalOf(http.get("/metadata/socket"))).toEqual(rateLimited());
        jest.advanceTimersByTime(59_999);
        expect(await refusalOf(http.get("/trading/user/trades"))).toEqual(rateLimited());
        jest.advanceTimersByTime(1);
        expect(await refusalOf(http.get("/trading/user/trades"))).toBeUndefined();
    });

    it("Should count the requests of every account together", async () => {
        const { market, buyer, http } = openMarket();
        market.requests.spendTheLimit();

        expect(await refusalOf(market.clientFor(buyer).get("/metadata/socket"))).toEqual(rateLimited());
        expect(await refusalOf(http.get("/metadata/socket"))).toEqual(rateLimited());
    });
});
