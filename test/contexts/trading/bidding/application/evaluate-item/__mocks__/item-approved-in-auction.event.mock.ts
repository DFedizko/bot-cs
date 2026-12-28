import { ItemApprovedInAuctionEvent } from "@/contexts/trading/bidding/application/evaluate-item/item-approved-in-auction.event";

export const itemApprovedInAuctionEvent = new ItemApprovedInAuctionEvent({
    auctionId: 288767047,
    accountId: 1,
    value: 3647,
    maxPrice: 3647,
    endsAt: Date.parse("2026-12-20T12:03:00Z"),
});
