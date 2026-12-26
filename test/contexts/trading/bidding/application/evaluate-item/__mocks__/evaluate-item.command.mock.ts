import { EvaluateItemCommand } from "@/contexts/trading/bidding/application/evaluate-item/evaluate-item.command";

export const AUCTION_ENDS_AT = Date.parse("2026-12-20T12:03:00Z");

export const evaluateItemCommand = (inAuction = true) =>
    new EvaluateItemCommand({
        itemId: 288767047,
        accountId: 1,
        itemName: "M4A4 | Cyber Security (Field-Tested)",
        price: 3647,
        referencePrice: 3801,
        aboveRecommendedPercentage: "-4.05",
        inAuction,
        ...(inAuction && { endsAt: AUCTION_ENDS_AT }),
    });
