export const HIDDEN_FIELDS: ReadonlySet<string> = new Set([
    "service",
    "traceId",
    "spanId",
    "parentSpanId",
    "accountId",
    "command",
    "level",
    "severity",
    "pid",
    "hostname",
    "time",
    "event",
    "msg",
    "err",
    "alert",
    "itemName",
    "marketHashName",
    "requestBody",
    "responseBody",
]);

export const MONEY_FIELDS: ReadonlySet<string> = new Set([
    "price",
    "referencePrice",
    "maxPrice",
    "bidValue",
    "highestBid",
    "maxBid",
    "rivalBid",
    "nextBid",
    "totalBalance",
    "reservedBalance",
    "availableBalance",
    "drift",
    "coinValue",
]);

export const FOREIGN_FIELDS: ReadonlySet<string> = new Set(["payload", "rawPayload", "raw"]);

export const MONEY_FIELDS_BY_TOPIC: Readonly<Record<string, readonly string[]>> = {
    auction: ["value", "values"],
    withdrawal: ["value"],
};

export const MAIN_AMOUNTS = [
    "price",
    "bidValue",
    "value",
    "coinValue",
    "valueCents",
    "purchaseCents",
    "saleCents",
    "soldCents",
    "creditedCents",
] as const;

export const MAIN_WORDS = ["outcome", "fact", "statusMessage", "reason", "leftReason"] as const;

export const MAIN_FIELDS_BY_EVENT: Readonly<Record<string, readonly string[]>> = {
    "auction.outbid": ["rivalBid"],
    "auction.counter_bid": ["nextBid"],
    "auction.finished": ["highestBid"],
    "account.synchronized": ["availableBalance"],
    "items.evaluated": ["evaluated", "approved", "rejected"],
};

export const LABELS_BY_OUTCOME: Readonly<Record<string, Readonly<Record<string, string>>>> = {
    "auction.finished": { won: "AUCTION WON", lost: "AUCTION LOST" },
};

export const GOOD_WORDS: ReadonlySet<string> = new Set([
    "won",
    "placed",
    "approved",
    "accepted",
    "confirmed",
    "received",
    "sold",
    "paid",
    "credited",
]);

export const NEGATIONS: ReadonlySet<string> = new Set(["not", "nothing", "no"]);
