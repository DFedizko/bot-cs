import { listActiveAuctions } from "../live/list-active-auctions";
import type { ShownSkin } from "../live/list-shown-skins";

const isAuction = ({ skin }: ShownSkin) => skin.endsAt !== null || skin.ladder.bids.length > 0;

export const countFinishingAuctions = (auctions: ReadonlyArray<ShownSkin>): number =>
    listActiveAuctions(auctions).filter(isAuction).length;
