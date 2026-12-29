import type { ComponentType } from "react";
import type { AuctionAction } from "../../model/auction-action";
import { BidPlacedDrawing } from "./drawings/bid-placed-drawing";
import { BidRefusedDrawing } from "./drawings/bid-refused-drawing";
import { BoughtDirectlyDrawing } from "./drawings/bought-directly-drawing";
import { BuyerFoundDrawing } from "./drawings/buyer-found-drawing";
import { CounterBidDrawing } from "./drawings/counter-bid-drawing";
import { CreditedDrawing } from "./drawings/credited-drawing";
import { DeliveryFailedDrawing } from "./drawings/delivery-failed-drawing";
import { LeftAtMaximumDrawing } from "./drawings/left-at-maximum-drawing";
import { ListedDrawing } from "./drawings/listed-drawing";
import { LostDrawing } from "./drawings/lost-drawing";
import { MatchFoundDrawing } from "./drawings/match-found-drawing";
import { MoneyHeldDrawing } from "./drawings/money-held-drawing";
import { OfferSentDrawing } from "./drawings/offer-sent-drawing";
import { OutbidDrawing } from "./drawings/outbid-drawing";
import { ReceivedDrawing } from "./drawings/received-drawing";
import { ReversedDrawing } from "./drawings/reversed-drawing";
import { WaitingForOfferDrawing } from "./drawings/waiting-for-offer-drawing";
import { WonDrawing } from "./drawings/won-drawing";

export const ACTION_DRAWINGS: Readonly<Record<AuctionAction, ComponentType>> = {
    match_found: MatchFoundDrawing,
    bid_placed: BidPlacedDrawing,
    outbid: OutbidDrawing,
    counter_bid: CounterBidDrawing,
    bid_refused: BidRefusedDrawing,
    won: WonDrawing,
    lost: LostDrawing,
    left_at_maximum: LeftAtMaximumDrawing,
    bought_directly: BoughtDirectlyDrawing,
    waiting_for_offer: WaitingForOfferDrawing,
    received: ReceivedDrawing,
    delivery_failed: DeliveryFailedDrawing,
    listed: ListedDrawing,
    buyer_found: BuyerFoundDrawing,
    offer_sent: OfferSentDrawing,
    money_held: MoneyHeldDrawing,
    credited: CreditedDrawing,
    reversed: ReversedDrawing,
};
