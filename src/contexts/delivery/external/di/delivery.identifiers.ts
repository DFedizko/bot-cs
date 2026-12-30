import type { DeliveryJournal } from "../../application/delivery-journal";
import { identifier } from "@/packages/external/di/identifier";
import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import type { EventListener } from "@/packages/application/event-listener";
import type { DeliveryRepository } from "../../application/delivery.repository";
import type { CsgTradesGateway } from "../../application/csg-trades.gateway";
import type { SteamCredentials } from "../../application/steam-credentials";
import type { ReceivedOffersGateway } from "../../application/accept-delivery-offer/received-offers.gateway";
import type { OfferAcceptanceGateway } from "../../application/accept-delivery-offer/offer-acceptance.gateway";
import type { OfferConfirmationGateway } from "../../application/confirm-trade-offer/offer-confirmation.gateway";
import type { OfferCancellationGateway } from "../../application/cancel-trade-offer/offer-cancellation.gateway";
import type { StartDeliveryCommand } from "../../application/start-delivery/start-delivery.command";
import type { AcceptDeliveryOfferCommand } from "../../application/accept-delivery-offer/accept-delivery-offer.command";
import type { ScamOffersFoundEvent } from "../../application/accept-delivery-offer/scam-offers-found.event";
import type { CommandBus } from "@/packages/application/command-bus";
import type { CancelTradeOfferCommand } from "../../application/cancel-trade-offer/cancel-trade-offer.command";
import type { ConfirmTradeOfferCommand } from "../../application/confirm-trade-offer/confirm-trade-offer.command";
import type { MarkDeliveryReceivedCommand } from "../../application/mark-delivery-received/mark-delivery-received.command";
import type { InspectItemCommand } from "../../application/inspect-item/inspect-item.command";
import type { ItemInspectionGateway } from "../../application/inspect-item/item-inspection.gateway";
import type { ItemReceivedEvent } from "@/contexts/shared-kernel/events/item-received.event";
import type { TradeLockEndedEvent } from "@/contexts/shared-kernel/events/trade-lock-ended.event";
import type { DisputeDeliveryCommand } from "../../application/dispute-delivery/dispute-delivery.command";
import type { TradeOfferAcceptedEvent } from "../../domain/delivery/events/trade-offer-accepted.event";
import type { DeliveryConfirmedEvent } from "../../domain/delivery/events/delivery-confirmed.event";
import type { SaleTradesGateway } from "../../application/sale-trades.gateway";
import type { SaleOffersGateway } from "../../application/sale-offers.gateway";
import type { SaleInventoryGateway } from "../../application/send-sale-offer/sale-inventory.gateway";
import type { SaleClock } from "../../application/sale-clock";
import type { SendSaleOfferCommand } from "../../application/send-sale-offer/send-sale-offer.command";
import type { ItemSoldEvent } from "@/contexts/shared-kernel/events/item-sold.event";
import type { SaleOfferWatch } from "../../application/sale-offer-watch";
import type { ResumeSalesCommand } from "../../application/resume-sales/resume-sales.command";
import type { SaleOffersStartupController } from "../../infrastructure/controllers/sale-offers.startup-controller";
import type { SaleTradeStatusWsController } from "../../infrastructure/controllers/sale-trade-status.ws-controller";
import type { SaleResender } from "../../application/check-sale-offer/sale-resender";
import type { FollowSaleOfferCommand } from "../../application/follow-sale-offer/follow-sale-offer.command";
import type { CheckSaleOfferCommand } from "../../application/check-sale-offer/check-sale-offer.command";
import type { SaleOfferSentEvent } from "@/contexts/shared-kernel/events/sale-offer-sent.event";
import type { CsgDeliveryHttp } from "../../infrastructure/http/csgoempire/csg-delivery.http";
import type { CsgTradeTrackingHttp } from "../../infrastructure/http/csgoempire/csg-trade-tracking.http";
import type { SteamSessions } from "../../infrastructure/steam/steam-sessions";
import type { DeliveryTrackers } from "../../application/delivery-trackers";
import type { TrackDeliveryCommand } from "../../application/track-delivery/track-delivery.command";
import type { EndPurchaseCommand } from "../../application/end-purchase/end-purchase.command";
import type { StopDeliveryTrackingCommand } from "../../application/stop-delivery-tracking/stop-delivery-tracking.command";
import type { Scheduler } from "../../infrastructure/tracking/scheduler";
import type { Clock } from "../../infrastructure/tracking/clock";
import type { TrackingOptions } from "../../infrastructure/tracking/tracking-options";
import type { CsgDeliveryWsClient } from "../../infrastructure/ws/csgoempire/csg-delivery.ws-client";
import type { WithdrawalTrackingDispatcher } from "../../infrastructure/controllers/withdrawal-tracking.dispatcher";
import type { TradeStatusWsController } from "../../infrastructure/controllers/trade-status.ws-controller";
import type { TradeTrackingGateway } from "../../application/renew-trade-tracking/trade-tracking.gateway";
import type { TrackingTokenGateway } from "../../application/renew-trade-tracking/tracking-token.gateway";
import type { TradeTrackingRenewals } from "../../application/renew-trade-tracking/trade-tracking-renewals";
import type { RenewalClock } from "../../application/renew-trade-tracking/renewal-clock";
import type { RenewTradeTrackingCommand } from "../../application/renew-trade-tracking/renew-trade-tracking.command";
import type { RenewalTimer } from "../../infrastructure/trade-tracking/renewal-timer";
import type { TradeTrackingStartupController } from "../../infrastructure/controllers/trade-tracking.startup-controller";
import type { ActiveWithdrawalsStartupController } from "../../infrastructure/controllers/active-withdrawals.startup-controller";

export const CSG_DELIVERY_HTTP = identifier<CsgDeliveryHttp>("CsgDeliveryHttp");
export const CSG_TRADE_TRACKING_HTTP = identifier<CsgTradeTrackingHttp>("CsgTradeTrackingHttp");
export const STEAM_SESSIONS = identifier<SteamSessions>("SteamSessions");
export const STEAM_CREDENTIALS = identifier<SteamCredentials>("SteamCredentials");
type SteamTradeOffers = ReceivedOffersGateway &
    OfferAcceptanceGateway &
    OfferConfirmationGateway &
    OfferCancellationGateway;

export const STEAM_TRADE_OFFERS = identifier<SteamTradeOffers>("SteamTradeOffers");
export const RECEIVED_OFFERS_GATEWAY = identifier<ReceivedOffersGateway>("ReceivedOffersGateway");
export const OFFER_ACCEPTANCE_GATEWAY = identifier<OfferAcceptanceGateway>("OfferAcceptanceGateway");
export const OFFER_CONFIRMATION_GATEWAY = identifier<OfferConfirmationGateway>("OfferConfirmationGateway");
export const OFFER_CANCELLATION_GATEWAY = identifier<OfferCancellationGateway>("OfferCancellationGateway");
export const CSG_TRADES = identifier<CsgTradesGateway>("CsgTradesGateway");
export const SALE_TRADES = identifier<SaleTradesGateway>("SaleTradesGateway");
export const SALE_OFFERS = identifier<SaleOffersGateway & SaleInventoryGateway>("SaleOffersGateway");
export const SALE_INVENTORY = identifier<SaleInventoryGateway>("SaleInventoryGateway");
export const SALE_CLOCK = identifier<SaleClock>("SaleClock");
export const SEND_SALE_OFFER_HANDLER = identifier<CommandHandler<SendSaleOfferCommand>>("SendSaleOfferHandler");
export const ON_ITEM_SOLD = identifier<EventListener<ItemSoldEvent>>("OnItemSoldSendOffer");
export const SALE_OFFER_WATCH = identifier<SaleOfferWatch>("SaleOfferWatch");
export const FOLLOW_SALE_OFFER_HANDLER = identifier<CommandHandler<FollowSaleOfferCommand>>("FollowSaleOfferHandler");
export const SALE_TRADE_STATUS_CONTROLLER = identifier<SaleTradeStatusWsController>("SaleTradeStatusWsController");
export const SALE_OFFERS_STARTUP_CONTROLLER = identifier<SaleOffersStartupController>("SaleOffersStartupController");
export const RESUME_SALES_HANDLER = identifier<CommandHandler<ResumeSalesCommand>>("ResumeSalesHandler");
export const SALE_RESENDER = identifier<SaleResender>("SaleResender");
export const CHECK_SALE_OFFER_HANDLER = identifier<CommandHandler<CheckSaleOfferCommand>>("CheckSaleOfferHandler");
export const ON_SALE_OFFER_SENT = identifier<EventListener<SaleOfferSentEvent>>("OnSaleOfferSentFollow");
export const DELIVERY_REPOSITORY = identifier<DeliveryRepository>("DeliveryRepository");

export const START_DELIVERY_HANDLER = identifier<CommandHandler<StartDeliveryCommand>>("StartDeliveryHandler");
export const ACCEPT_OFFER_HANDLER =
    identifier<CommandHandler<AcceptDeliveryOfferCommand>>("AcceptDeliveryOfferHandler");
export const CANCEL_OFFER_HANDLER = identifier<CommandHandler<CancelTradeOfferCommand>>("CancelTradeOfferHandler");
export const CONFIRM_OFFER_HANDLER = identifier<CommandHandler<ConfirmTradeOfferCommand>>("ConfirmTradeOfferHandler");
export const MARK_RECEIVED_HANDLER =
    identifier<CommandHandler<MarkDeliveryReceivedCommand>>("MarkDeliveryReceivedHandler");
export const DISPUTE_DELIVERY_HANDLER = identifier<CommandHandler<DisputeDeliveryCommand>>("DisputeDeliveryHandler");

export const ITEM_INSPECTION = identifier<ItemInspectionGateway>("ItemInspectionGateway");
export const INSPECT_ITEM_HANDLER = identifier<CommandHandler<InspectItemCommand>>("InspectItemHandler");
export const ON_RECEIVED_INSPECT = identifier<EventListener<ItemReceivedEvent>>("OnItemReceivedInspect");
export const ON_LOCK_ENDED_INSPECT = identifier<EventListener<TradeLockEndedEvent>>("OnTradeLockEndedInspect");

export const DELIVERY_COMMAND_BUS = identifier<CommandBus>("DeliveryCommandBus");
export const ON_SCAM_OFFERS_FOUND = identifier<EventListener<ScamOffersFoundEvent>>("OnScamOffersFoundCancelOffers");
export const ON_OFFER_ACCEPTED = identifier<EventListener<TradeOfferAcceptedEvent>>("OnTradeOfferAcceptedConfirm");
export const ON_DELIVERY_CONFIRMED = identifier<EventListener<DeliveryConfirmedEvent>>(
    "OnDeliveryConfirmedMarkReceived",
);

export const SCHEDULER = identifier<Scheduler>("Scheduler");
export const CLOCK = identifier<Clock>("Clock");
export const DELIVERY_JOURNAL = identifier<DeliveryJournal>("DeliveryJournal");
export const TRACKING_OPTIONS = identifier<TrackingOptions>("TrackingOptions");
export const DELIVERY_TRACKERS = identifier<DeliveryTrackers>("DeliveryTrackers");
export const TRACK_DELIVERY_HANDLER = identifier<CommandHandler<TrackDeliveryCommand>>("TrackDeliveryHandler");
export const END_PURCHASE_HANDLER = identifier<CommandHandler<EndPurchaseCommand>>("EndPurchaseHandler");
export const STOP_TRACKING_HANDLER =
    identifier<CommandHandler<StopDeliveryTrackingCommand>>("StopDeliveryTrackingHandler");
export const CSG_DELIVERY_WS_CLIENT = identifier<CsgDeliveryWsClient>("CsgDeliveryWsClient");
export const WITHDRAWAL_DISPATCHER = identifier<WithdrawalTrackingDispatcher>("WithdrawalTrackingDispatcher");
export const TRADE_STATUS_CONTROLLER = identifier<TradeStatusWsController>("TradeStatusWsController");
export const ACTIVE_WITHDRAWALS_CONTROLLER = identifier<ActiveWithdrawalsStartupController>(
    "ActiveWithdrawalsStartupController",
);

export const TRADE_TRACKING = identifier<TradeTrackingGateway>("TradeTrackingGateway");
export const TRACKING_TOKENS = identifier<TrackingTokenGateway>("TrackingTokenGateway");
export const TRACKING_RENEWALS = identifier<TradeTrackingRenewals>("TradeTrackingRenewals");
export const RENEWAL_CLOCK = identifier<RenewalClock>("RenewalClock");
export const RENEWAL_TIMER = identifier<RenewalTimer>("RenewalTimer");
export const RENEW_TRACKING_HANDLER =
    identifier<CommandHandler<RenewTradeTrackingCommand>>("RenewTradeTrackingHandler");
export const TRACKING_STARTUP = identifier<TradeTrackingStartupController>("TradeTrackingStartupController");
