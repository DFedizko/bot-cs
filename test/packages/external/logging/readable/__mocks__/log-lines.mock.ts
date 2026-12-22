type Fields = Record<string, unknown>;

export const AUCTION_ID = 500100;
export const TRADE_ID = 700200;
export const ITEM_NAME = "Dreams & Nightmares Case";
export const PROVIDER_MESSAGE = "This item has already a higher bid.";
export const BUG_MESSAGE = "accounts is not iterable";
export const LINE_TIME = new Date(2026, 10, 22, 13, 0, 22);
export const LINE_CLOCK = "13:00:22";

const INFO = 30;
const WARN = 40;
const ERROR = 50;
const BAD_REQUEST = 400;

export const logLine = (fields: Fields = {}): string =>
    JSON.stringify({
        level: INFO,
        time: LINE_TIME.toISOString(),
        service: "bot-cs",
        traceId: "trace-1",
        spanId: "span-1",
        parentSpanId: "span-0",
        accountId: 42,
        command: "place_bid",
        severity: "info",
        ...fields,
    });

export const itemApprovedLine = () =>
    logLine({
        event: "item.approved",
        depositId: AUCTION_ID,
        itemName: ITEM_NAME,
        price: 90,
        referencePrice: 95,
        aboveRecommendedPercentage: "-6",
        maxPrice: 89,
        inAuction: true,
    });

export const bidPlacedLine = (fields: Fields = {}) =>
    logLine({
        event: "bid.placed",
        depositId: AUCTION_ID,
        bidValue: 90,
        latencyMs: 888.723,
        highestBid: 90,
        endsAt: new Date(2026, 10, 22, 13, 3, 21).toISOString(),
        ...fields,
    });

export const auctionLeftLine = (fields: Fields = {}) =>
    logLine({
        event: "auction.left",
        depositId: AUCTION_ID,
        reason: "next_bid_above_max",
        rivalBid: 90,
        nextBid: 91,
        maxBid: 89,
        ...fields,
    });

export const auctionFinishedLine = (outcome: string) =>
    logLine({
        event: "auction.finished",
        depositId: AUCTION_ID,
        itemName: ITEM_NAME,
        maxBid: 136,
        outcome,
        bids: { count: 1, values: [136], placed: 1, rejected: 0, failed: 0 },
        rivalBids: [],
        highestBid: 136,
        durationMs: 101158,
    });

export const bidRejectedLine = () =>
    logLine({
        level: WARN,
        severity: "warn",
        event: "bid.rejected",
        depositId: AUCTION_ID,
        bidValue: 90,
        status: BAD_REQUEST,
        responseBody: { success: false, message: PROVIDER_MESSAGE, data: { error_key: "bid_already_placed" } },
        err: {
            type: "BidRejectedError",
            message: "The bid was rejected: Request failed with status code 400",
            stack: "Error: The bid was rejected\n    at classify (/bot/classify.ts:1:1)",
        },
        msg: "The bid was rejected: Request failed with status code 400",
    });

export const commandFailedLine = (err: Fields = {}) =>
    logLine({
        level: ERROR,
        severity: "error",
        event: "command.failed",
        auctionId: AUCTION_ID,
        err: {
            type: "TypeError",
            message: BUG_MESSAGE,
            stack: `TypeError: ${BUG_MESSAGE}\n    at handle (/bot/src/handler.ts:12:3)\n    at dispatch (/bot/src/bus.ts:9:1)`,
            ...err,
        },
        msg: BUG_MESSAGE,
    });

export const saleAlertLine = () =>
    logLine({
        level: ERROR,
        severity: "error",
        event: "sale.cancelled_by_unknown_party",
        depositId: AUCTION_ID,
        suspicion: "api_key_scam",
        alert: "sale",
    });
