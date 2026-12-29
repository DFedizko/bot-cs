import type { CommandBus } from "@/packages/application/command-bus";
import type { EvaluationTallyLoggingAdapter } from "../../infrastructure/observability/evaluation-tally.logging-adapter";
import type { EvaluationNews } from "../../application/evaluate-item/evaluation-news";
import type { Announcer } from "../../application/announcer";
import type { AuctionJournal } from "../../application/auction-journal";
import type { Timer } from "@/packages/infrastructure/deferred-command/timer";
import type { Clock } from "@/packages/application/clock";
import { identifier } from "@/packages/external/di/identifier";
import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import type { QueryHandler } from "@/packages/building-blocks/query-handler";
import type { EventListener } from "@/packages/application/event-listener";
import type { AccountRepository } from "../../application/account.repository";
import type { AuctionParticipationRepository } from "../../application/auction-participation.repository";
import type { WantedItemRepository } from "../../application/wanted-item.repository";
import type { BiddingPauseRepository } from "../../application/bidding-pause.repository";
import type { BiddingPauseDao } from "../../infrastructure/daos/bidding-pause.dao";
import type { BiddingPauseRepositoryCached } from "../../infrastructure/repositories/bidding-pause.repository.cached";
import type { WantedItemDao } from "../../infrastructure/daos/wanted-item.dao";
import type { WantedItemRepositoryCached } from "../../infrastructure/repositories/wanted-item.repository.cached";
import type { AccountStoreInMemory } from "../../infrastructure/stores/account.store.in-memory";
import type { AccountsDao } from "../../application/list-accounts/accounts.dao";
import type { AccountBalanceLookup } from "../../application/look-up-account-balance/account-balance-lookup";
import type { ListAccountsQuery } from "../../application/list-accounts/list-accounts.query";
import type { ListAccountsResponse } from "../../application/list-accounts/list-accounts.response";
import type {
    ListAccountsHttpController,
    ListAccountsInput,
} from "../../infrastructure/controllers/list-accounts.http-controller";
import type { UserCurrencyConverter } from "../../application/user-currency.converter";
import type { WantedItemsDao } from "../../application/list-wanted-items/wanted-items.dao";
import type { CatalogDetailsGateway } from "../../application/list-wanted-items/catalog-details.gateway";
import type { ListWantedItemsQuery } from "../../application/list-wanted-items/list-wanted-items.query";
import type { ListWantedItemsResponse } from "../../application/list-wanted-items/list-wanted-items.response";
import type { AuctionGateway } from "../../application/place-bid/auction.gateway";
import type { WithdrawalGateway } from "../../application/withdraw-item/withdrawal.gateway";
import type { AccountSnapshotGateway } from "../../application/synchronize-account/account-snapshot.gateway";
import type { DepositCreditedEvent } from "@/contexts/shared-kernel/events/deposit-credited.event";
import type { ActiveTradesGateway } from "../../application/synchronize-account/active-trades.gateway";
import type { AnnouncePauseCommand } from "../../application/announce-pause/announce-pause.command";
import type { ToggleBiddingCommand } from "../../application/toggle-bidding/toggle-bidding.command";
import type { AccountPauseDao } from "../../application/read-bidding-pause/account-pause.dao";
import type { ReadBiddingPauseQuery } from "../../application/read-bidding-pause/read-bidding-pause.query";
import type { ReadBiddingPauseResponse } from "../../application/read-bidding-pause/read-bidding-pause.response";
import type { ReadBiddingPauseHttpController } from "../../infrastructure/controllers/read-bidding-pause.http-controller";
import type { ToggleBiddingHttpController } from "../../infrastructure/controllers/toggle-bidding.http-controller";
import type { AddWantedItemCommand } from "../../application/add-wanted-item/add-wanted-item.command";
import type { EditWantedItemCommand } from "../../application/edit-wanted-item/edit-wanted-item.command";
import type { EvaluateItemCommand } from "../../application/evaluate-item/evaluate-item.command";
import type { ItemApprovedInAuctionEvent } from "../../application/evaluate-item/item-approved-in-auction.event";
import type { ItemApprovedOffAuctionEvent } from "../../application/evaluate-item/item-approved-off-auction.event";
import type { ResumeParticipationsCommand } from "../../application/resume-participations/resume-participations.command";
import type { RivalBidAnswerer } from "../../application/track-auction-update/rival-bid.answerer";
import type { OnPurchaseEndParticipation } from "../../application/end-auction-participation/on-purchase-end-participation";
import type { DeletedItemWsController } from "../../infrastructure/controllers/deleted-item.ws-controller";
import type { ParticipationsStartup } from "../../infrastructure/controllers/participations.startup";
import type { AccountChanges } from "../../application/account-changes";
import type { AccountSynchronizer } from "../../application/synchronize-account/account.synchronizer";
import type { ResynchronizeAccountCommand } from "../../application/synchronize-account/resynchronize-account.command";
import type { SettleReservationCommand } from "../../application/settle-reservation/settle-reservation.command";
import type { OnPurchaseEndedSettleReservation } from "../../application/settle-reservation/on-purchase-ended-settle-reservation";
import type { AccountSyncStartup } from "../../infrastructure/controllers/account-sync.startup";
import type { OnOutbidMissedResumeParticipations } from "../../application/resume-participations/on-outbid-missed-resume-participations";
import type { ParticipationEnder } from "../../application/end-auction-participation/participation.ender";
import type { EndParticipationsCommand } from "../../application/end-auction-participation/end-participations.command";
import type { SweepParticipationsCommand } from "../../application/end-auction-participation/sweep-participations.command";
import type { AuctionParticipationDao } from "../../infrastructure/daos/auction-participation.dao";
import type { AuctionParticipationRepositoryCached } from "../../infrastructure/repositories/auction-participation.repository.cached";
import type { WithdrawItemCommand } from "../../application/withdraw-item/withdraw-item.command";
import type { PlaceBidCommand } from "../../application/place-bid/place-bid.command";
import type { RemoveWantedItemCommand } from "../../application/remove-wanted-item/remove-wanted-item.command";
import type { ToggleWantedItemCommand } from "../../application/toggle-wanted-item/toggle-wanted-item.command";
import type { SynchronizeAccountCommand } from "../../application/synchronize-account/synchronize-account.command";
import type { OutbidEvent } from "../../application/track-auction-update/outbid.event";
import type { TrackAuctionUpdateCommand } from "../../application/track-auction-update/track-auction-update.command";
import type { CsgoempireAuctionHttp } from "../../infrastructure/http/csgoempire/csgoempire-auction.http";
import type { CsgoempireTradeHttp } from "../../infrastructure/http/csgoempire/csgoempire-trade.http";
import type { NewItemWsController } from "../../infrastructure/controllers/new-item.ws-controller";
import type {
    AddWantedItemHttpController,
    AddWantedItemInput,
} from "../../infrastructure/controllers/add-wanted-item.http-controller";
import type {
    EditWantedItemHttpController,
    EditWantedItemInput,
} from "../../infrastructure/controllers/edit-wanted-item.http-controller";
import type {
    RemoveWantedItemHttpController,
    RemoveWantedItemInput,
} from "../../infrastructure/controllers/remove-wanted-item.http-controller";
import type {
    ToggleWantedItemHttpController,
    ToggleWantedItemInput,
} from "../../infrastructure/controllers/toggle-wanted-item.http-controller";
import type {
    ListWantedItemsHttpController,
    ListWantedItemsInput,
} from "../../infrastructure/controllers/list-wanted-items.http-controller";
import type { Validator } from "@/packages/infrastructure/validation/validator";
import type { AuctionUpdateWsController } from "../../infrastructure/controllers/auction-update.ws-controller";
import type { BidRetries } from "../../application/place-bid/bid-retries";
import type { BidPlacedEvent } from "../../application/place-bid/bid-placed.event";
import type { ItemWithdrawnEvent } from "../../application/withdraw-item/item-withdrawn.event";

export const CSGOEMPIRE_AUCTION_HTTP = identifier<CsgoempireAuctionHttp>("CsgoempireAuctionHttp");
export const CSGOEMPIRE_TRADE_HTTP = identifier<CsgoempireTradeHttp>("CsgoempireTradeHttp");
export const AUCTION_GATEWAY = identifier<AuctionGateway>("AuctionGateway");
export const WITHDRAWAL_GATEWAY = identifier<WithdrawalGateway>("WithdrawalGateway");
export const ACTIVE_TRADES_GATEWAY = identifier<ActiveTradesGateway>("ActiveTradesGateway");
export const ACCOUNT_STORE = identifier<AccountStoreInMemory>("AccountStore");
export const ACCOUNT_REPOSITORY = identifier<AccountRepository>("AccountRepository");
export const ACCOUNTS_DAO = identifier<AccountsDao>("AccountsDao");
export const ACCOUNT_BALANCE_LOOKUP = identifier<AccountBalanceLookup>("AccountBalanceLookup");
export const WANTED_ITEM_DAO = identifier<WantedItemDao>("WantedItemDao");
export const WANTED_ITEM_REPO_DAO_IMPL = identifier<WantedItemRepository>("WantedItemRepositoryDaoImpl");
export const WANTED_ITEM_CACHE = identifier<WantedItemRepositoryCached>("WantedItemRepositoryCached");
export const WANTED_ITEM_REPOSITORY = identifier<WantedItemRepository>("WantedItemRepository");
export const WANTED_ITEMS_DAO = identifier<WantedItemsDao>("WantedItemsDao");
export const CATALOG_DETAILS_GATEWAY = identifier<CatalogDetailsGateway>("CatalogDetailsGateway");
export const AUCTION_PARTICIPATION_REPO = identifier<AuctionParticipationRepository>("AuctionParticipationRepository");
export const PARTICIPATION_DAO = identifier<AuctionParticipationDao>("AuctionParticipationDao");
export const PARTICIPATION_REPO_DAO_IMPL = identifier<AuctionParticipationRepository>("ParticipationRepositoryDaoImpl");
export const PARTICIPATION_CACHE = identifier<AuctionParticipationRepositoryCached>("ParticipationRepositoryCached");
export const BIDDING_PAUSE_DAO = identifier<BiddingPauseDao>("BiddingPauseDao");
export const BIDDING_PAUSE_CACHE = identifier<BiddingPauseRepositoryCached>("BiddingPauseRepositoryCached");
export const BIDDING_PAUSE_REPOSITORY = identifier<BiddingPauseRepository>("BiddingPauseRepository");
export const ACCOUNT_PAUSE_DAO = identifier<AccountPauseDao>("AccountPauseDao");
export const TOGGLE_BIDDING_CONTROLLER = identifier<ToggleBiddingHttpController>("ToggleBiddingHttpController");
export const READ_BIDDING_PAUSE_CONTROLLER = identifier<ReadBiddingPauseHttpController>(
    "ReadBiddingPauseHttpController",
);
export const NEW_ITEM_CONTROLLER = identifier<NewItemWsController>("NewItemWsController");
export const AUCTION_UPDATE_CONTROLLER = identifier<AuctionUpdateWsController>("AuctionUpdateWsController");
export const ADD_WANTED_ITEM_CONTROLLER = identifier<AddWantedItemHttpController>("AddWantedItemHttpController");
export const EDIT_WANTED_ITEM_CONTROLLER = identifier<EditWantedItemHttpController>("EditWantedItemHttpController");
export const REMOVE_WANTED_ITEM_CONTROLLER = identifier<RemoveWantedItemHttpController>(
    "RemoveWantedItemHttpController",
);
export const TOGGLE_WANTED_ITEM_CONTROLLER = identifier<ToggleWantedItemHttpController>(
    "ToggleWantedItemHttpController",
);
export const LIST_WANTED_ITEMS_CONTROLLER = identifier<ListWantedItemsHttpController>("ListWantedItemsHttpController");
export const LIST_ACCOUNTS_CONTROLLER = identifier<ListAccountsHttpController>("ListAccountsHttpController");
export const LIST_ACCOUNTS_VALIDATOR = identifier<Validator<ListAccountsInput>>("ListAccountsValidator");
export const USER_CURRENCY_CONVERTER = identifier<UserCurrencyConverter>("UserCurrencyConverter");
export const LIST_WANTED_ITEMS_VALIDATOR = identifier<Validator<ListWantedItemsInput>>("ListWantedItemsValidator");
export const ADD_WANTED_ITEM_VALIDATOR = identifier<Validator<AddWantedItemInput>>("AddWantedItemValidator");
export const EDIT_WANTED_ITEM_VALIDATOR = identifier<Validator<EditWantedItemInput>>("EditWantedItemValidator");
export const REMOVE_WANTED_ITEM_VALIDATOR = identifier<Validator<RemoveWantedItemInput>>("RemoveWantedItemValidator");
export const TOGGLE_WANTED_ITEM_VALIDATOR = identifier<Validator<ToggleWantedItemInput>>("ToggleWantedItemValidator");

export const LIST_WANTED_ITEMS_HANDLER =
    identifier<QueryHandler<ListWantedItemsQuery, ListWantedItemsResponse>>("ListWantedItemsHandler");
export const LIST_ACCOUNTS_HANDLER =
    identifier<QueryHandler<ListAccountsQuery, ListAccountsResponse>>("ListAccountsHandler");
export const ADD_WANTED_ITEM_HANDLER = identifier<CommandHandler<AddWantedItemCommand>>("AddWantedItemHandler");
export const EDIT_WANTED_ITEM_HANDLER = identifier<CommandHandler<EditWantedItemCommand>>("EditWantedItemHandler");
export const REMOVE_WANTED_ITEM_HANDLER =
    identifier<CommandHandler<RemoveWantedItemCommand>>("RemoveWantedItemHandler");
export const TOGGLE_WANTED_ITEM_HANDLER =
    identifier<CommandHandler<ToggleWantedItemCommand>>("ToggleWantedItemHandler");
export const TOGGLE_BIDDING_HANDLER = identifier<CommandHandler<ToggleBiddingCommand>>("ToggleBiddingHandler");
export const ANNOUNCE_PAUSE_HANDLER = identifier<CommandHandler<AnnouncePauseCommand>>("AnnouncePauseHandler");
export const READ_BIDDING_PAUSE_HANDLER =
    identifier<QueryHandler<ReadBiddingPauseQuery, ReadBiddingPauseResponse>>("ReadBiddingPauseHandler");
export const EVALUATION_TALLY = identifier<EvaluationTallyLoggingAdapter>("EvaluationTally");
export const EVALUATION_NEWS = identifier<EvaluationNews>("EvaluationNews");
export const AUCTION_JOURNAL = identifier<AuctionJournal>("AuctionJournal");
export const ANNOUNCER = identifier<Announcer>("Announcer");
export const ANNOUNCEMENT_TIMER = identifier<Timer>("AnnouncementTimer");
export const BIDDING_TIMER = identifier<Timer>("BiddingTimer");
export const BIDDING_CLOCK = identifier<Clock>("BiddingClock");
export const EVALUATE_ITEM_HANDLER = identifier<CommandHandler<EvaluateItemCommand>>("EvaluateItemHandler");
export const SYNC_ACCOUNT_HANDLER = identifier<CommandHandler<SynchronizeAccountCommand>>("SyncAccountHandler");
export const BID_RETRIES = identifier<BidRetries>("BidRetries");
export const PLACE_BID_HANDLER = identifier<CommandHandler<PlaceBidCommand>>("PlaceBidHandler");
export const DEFERRED_COMMAND_BUS = identifier<Pick<CommandBus, "dispatch">>("DeferredCommandBus");
export const WITHDRAW_ITEM_HANDLER = identifier<CommandHandler<WithdrawItemCommand>>("WithdrawItemHandler");
export const PARTICIPATION_ENDER = identifier<ParticipationEnder>("ParticipationEnder");
export const END_PARTICIPATIONS_HANDLER =
    identifier<CommandHandler<EndParticipationsCommand>>("EndParticipationsHandler");
export const RESUME_PARTICIPATIONS_HANDLER =
    identifier<CommandHandler<ResumeParticipationsCommand>>("ResumeParticipationsHandler");
export const RIVAL_BID_ANSWERER = identifier<RivalBidAnswerer>("RivalBidAnswerer");
export const ON_CONFIRMED_END_PARTICIPATION = identifier<OnPurchaseEndParticipation>("OnPurchaseConfirmedEnd");
export const ON_ENDED_END_PARTICIPATION = identifier<OnPurchaseEndParticipation>("OnPurchaseEndedEnd");
export const DELETED_ITEM_CONTROLLER = identifier<DeletedItemWsController>("DeletedItemWsController");
export const PARTICIPATIONS_STARTUP = identifier<ParticipationsStartup>("ParticipationsStartup");
export const SWEEP_PARTICIPATIONS_HANDLER =
    identifier<CommandHandler<SweepParticipationsCommand>>("SweepParticipationsHandler");
export const TRACK_AUCTION_HANDLER = identifier<CommandHandler<TrackAuctionUpdateCommand>>("TrackAuctionUpdateHandler");

export const ON_APPROVED_IN_AUCTION = identifier<EventListener<ItemApprovedInAuctionEvent>>(
    "OnItemApprovedInAuctionPlaceBid",
);
export const ON_APPROVED_OFF_AUCTION = identifier<EventListener<ItemApprovedOffAuctionEvent>>(
    "OnItemApprovedOffAuctionWithdraw",
);
export const ON_OUTBID = identifier<EventListener<OutbidEvent>>("OnOutbidCounterBid");
export const ON_BID_PLACED = identifier<EventListener<BidPlacedEvent>>("OnBidPlacedAnnounceAttempt");
export const ON_ITEM_WITHDRAWN = identifier<EventListener<ItemWithdrawnEvent>>("OnItemWithdrawnAnnounceAttempt");
export const ACCOUNT_CHANGES = identifier<AccountChanges>("AccountChanges");
export const ACCOUNT_SYNCHRONIZER = identifier<AccountSynchronizer>("AccountSynchronizer");
export const ACCOUNT_SYNC_STARTUP = identifier<AccountSyncStartup>("AccountSyncStartup");
export const RESYNC_ACCOUNT_HANDLER = identifier<CommandHandler<ResynchronizeAccountCommand>>("ResyncAccountHandler");
export const SETTLE_RESERVATION_HANDLER =
    identifier<CommandHandler<SettleReservationCommand>>("SettleReservationHandler");
export const ON_PURCHASE_ENDED_SETTLE = identifier<OnPurchaseEndedSettleReservation>(
    "OnPurchaseEndedSettleReservation",
);
export const ON_OUTBID_MISSED = identifier<OnOutbidMissedResumeParticipations>("OnOutbidMissedResumeParticipations");
export const ACCOUNT_SNAPSHOT_GATEWAY = identifier<AccountSnapshotGateway>("AccountSnapshotGateway");
export const ON_DEPOSIT_CREDITED = identifier<EventListener<DepositCreditedEvent>>(
    "OnDepositCreditedSynchronizeAccount",
);
