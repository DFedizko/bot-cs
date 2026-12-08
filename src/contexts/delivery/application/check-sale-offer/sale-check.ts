import type { SaleTradePhase } from "../../domain/sale-offer-follow-up/sale-trade-phase";
import type { SentOffer } from "../../domain/sale-offer-verification/sent-offer";
import type { SaleTradeDTO } from "../sale-trades.gateway";
import type { WatchedSaleOffer } from "../sale-offer-watch";

export type SaleCheck = { watched: WatchedSaleOffer; offer: SentOffer; trade?: SaleTradeDTO; phase?: SaleTradePhase };
