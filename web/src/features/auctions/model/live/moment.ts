import type { SkinInProgress } from "../activity/skin-in-progress";
import type { AuctionAction } from "../auction-action";

export type PassedBid = { entryId: string; priceCents: number };

export type Moment = {
    entryId: string;
    itemId: string;
    action: AuctionAction;
    priceCents: number | null;
    respondedInMs: number | null;
    passedBid: PassedBid | null;
    isWaitingItsTurn: boolean;
    skin: SkinInProgress | null;
    endsAt: number;
};
