export const WATCH_ACTIVITY_EXAMPLE = {
    accountId: "303119",
    timeZone: "America/Sao_Paulo",
};

const AT = 1_740_000_000_000;

export const BID_PLACED_EXAMPLE = {
    id: "0f8b2c1e-42",
    name: "bid_placed" as const,
    data: {
        kind: "bid_placed" as const,
        accountId: 303119,
        at: AT,
        itemId: "310000001",
        itemName: "AWP | Asiimov (Field-Tested)",
        details: {
            imageUrl: "https://community.akamai.steamstatic.com/economy/image/asiimov",
            type: "Skin",
            rarity: "Covert",
            wearName: "Field-Tested",
            wearFloat: null,
            stickers: null,
            fadePercentage: null,
            bluePercentage: null,
        },
        priceCents: 1_010,
        isCounterBid: true,
        respondedInMs: 140,
        endsAt: AT + 60_000,
    },
};
