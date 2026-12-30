import type { EvaluationNews } from "../../application/evaluate-item/evaluation-news";
import type { EvaluationTally } from "../../application/evaluate-item/evaluation-tally";
import type { AuctionJournal } from "../../application/auction-journal";
import { ContainerModule, type ContainerModuleLoadOptions } from "inversify";
import { bindAccountBalance } from "./bidding-account.bindings";
import { bindBiddingObservability } from "./bidding-observability.bindings";
import { bindCoreListeners } from "./bidding-listeners.bindings";
import {
    COMMAND_BUS,
    COMMAND_DISPATCHER,
    COMMAND_HANDLER,
    EVENT_BUS,
    CLOCK,
    LOGGER,
} from "@/packages/external/di/packages.identifiers";
import type { Clock } from "@/packages/application/clock";
import type { CommandDispatcher } from "@/packages/infrastructure/command-bus/command-dispatcher";
import {
    CSG_WS_CLIENT,
    CSGOEMPIRE_HTTP_CLIENT,
} from "@/contexts/trading/shared/external/di/trading-shared.identifiers";
import type { CsgWsClient } from "@/contexts/trading/shared/infrastructure/csgoempire/csg.ws-client";
import type { EventBus } from "@/packages/application/event-bus";
import type { Logger } from "@/packages/application/logger";
import type { HttpClient } from "@/packages/infrastructure/http/http-client";
import type { BiddingPauseRepository } from "../../application/bidding-pause.repository";
import type { WantedItemRepository } from "../../application/wanted-item.repository";
import type { CsgoempireTradeHttp } from "../../infrastructure/http/csgoempire/csgoempire-trade.http";
import { AddWantedItemCommandHandler } from "../../application/add-wanted-item/add-wanted-item.command-handler";
import { EditWantedItemCommandHandler } from "../../application/edit-wanted-item/edit-wanted-item.command-handler";
import { RemoveWantedItemCommandHandler } from "../../application/remove-wanted-item/remove-wanted-item.command-handler";
import { ToggleWantedItemCommandHandler } from "../../application/toggle-wanted-item/toggle-wanted-item.command-handler";
import { EvaluateItemCommandHandler } from "../../application/evaluate-item/evaluate-item.command-handler";
import { PlaceBidCommandHandler } from "../../application/place-bid/place-bid.command-handler";
import { WithdrawItemCommandHandler } from "../../application/withdraw-item/withdraw-item.command-handler";
import { BidRetriesTimerAdapter } from "../../infrastructure/scheduling/bid-retries.timer-adapter";
import { bindAuctionTracking } from "./bidding-tracking.bindings";
import { ActiveTradesGatewayCsgAdapter } from "../../infrastructure/gateways/active-trades.gateway.csg-adapter";
import { AccountRepositoryInMemory } from "../../infrastructure/repositories/account.repository.in-memory";
import { bindBiddingPause } from "./bidding-pause.bindings";
import { bindParticipations } from "./bidding-participations.bindings";
import { WantedItemRepositoryCached } from "../../infrastructure/repositories/wanted-item.repository.cached";
import { AccountStoreInMemory } from "../../infrastructure/stores/account.store.in-memory";
import { WantedItemDaoDrizzle } from "../daos/wanted-item.dao.drizzle";
import { WantedItemRepositoryDaoImpl } from "../../infrastructure/repositories/wanted-item.repository.dao-impl";
import type { WantedItemDao } from "../../infrastructure/daos/wanted-item.dao";
import { DATABASE } from "@/packages/external/database/database.identifiers";
import type { DrizzleDatabase } from "@/packages/external/database/drizzle-database";
import { bindBiddingQueries } from "./bidding-queries.bindings";
import { UserCurrencyConverter } from "../../application/user-currency.converter";
import { CurrencyConverter } from "@/contexts/shared-kernel/domain/currency-converter";
import { NewItemWsController } from "../../infrastructure/controllers/new-item.ws-controller";
import { AuctionUpdateWsController } from "../../infrastructure/controllers/auction-update.ws-controller";
import { CsgoempireAuctionHttpAdapter } from "../http/csgoempire/csgoempire-auction.http.adapter";
import { CsgoempireTradeHttpAdapter } from "../http/csgoempire/csgoempire-trade.http.adapter";
import {
    ACCOUNT_CHANGES,
    ACCOUNT_REPOSITORY,
    ACCOUNT_STORE,
    ACTIVE_TRADES_GATEWAY,
    ADD_WANTED_ITEM_HANDLER,
    AUCTION_GATEWAY,
    AUCTION_UPDATE_CONTROLLER,
    CSGOEMPIRE_AUCTION_HTTP,
    CSGOEMPIRE_TRADE_HTTP,
    EDIT_WANTED_ITEM_HANDLER,
    EVALUATE_ITEM_HANDLER,
    EVALUATION_NEWS,
    EVALUATION_TALLY,
    AUCTION_JOURNAL,
    BIDDING_PAUSE_REPOSITORY,
    BID_RETRIES,
    BIDDING_CLOCK,
    BIDDING_TIMER,
    NEW_ITEM_CONTROLLER,
    DEFERRED_COMMAND_BUS,
    PARTICIPATION_CACHE,
    PLACE_BID_HANDLER,
    REMOVE_WANTED_ITEM_HANDLER,
    TOGGLE_WANTED_ITEM_HANDLER,
    WANTED_ITEM_REPOSITORY,
    WANTED_ITEM_REPO_DAO_IMPL,
    WANTED_ITEM_DAO,
    WANTED_ITEM_CACHE,
    WITHDRAW_ITEM_HANDLER,
    USER_CURRENCY_CONVERTER,
    WITHDRAWAL_GATEWAY,
} from "./bidding.identifiers";

const COMMAND_HANDLERS = [
    EVALUATE_ITEM_HANDLER,
    ADD_WANTED_ITEM_HANDLER,
    EDIT_WANTED_ITEM_HANDLER,
    REMOVE_WANTED_ITEM_HANDLER,
    TOGGLE_WANTED_ITEM_HANDLER,
    PLACE_BID_HANDLER,
    WITHDRAW_ITEM_HANDLER,
];

export class BiddingModule extends ContainerModule {
    constructor() {
        super((options) => BiddingModule.bindAll(options));
    }

    private static bindAll(options: ContainerModuleLoadOptions): void {
        BiddingModule.bindCsgoempire(options);
        BiddingModule.bindRepositories(options);
        BiddingModule.bindWantedItemHandlers(options);
        BiddingModule.bindAuctionHandlers(options);
        BiddingModule.registerCommandHandlers(options);
        bindBiddingQueries(options);
        bindCoreListeners(options);
        bindAccountBalance(options);
        bindBiddingObservability(options);
        bindParticipations(options);
        bindBiddingPause(options);
        bindAuctionTracking(options);
        BiddingModule.bindControllers(options);
    }

    private static bindCsgoempire({ bind }: ContainerModuleLoadOptions): void {
        bind(CSGOEMPIRE_AUCTION_HTTP)
            .toResolvedValue((client: HttpClient) => new CsgoempireAuctionHttpAdapter(client), [CSGOEMPIRE_HTTP_CLIENT])
            .inSingletonScope();
        bind(CSGOEMPIRE_TRADE_HTTP)
            .toResolvedValue((client: HttpClient) => new CsgoempireTradeHttpAdapter(client), [CSGOEMPIRE_HTTP_CLIENT])
            .inSingletonScope();
        bind(ACTIVE_TRADES_GATEWAY)
            .toResolvedValue(
                (http: CsgoempireTradeHttp) => new ActiveTradesGatewayCsgAdapter(http),
                [CSGOEMPIRE_TRADE_HTTP],
            )
            .inSingletonScope();
    }

    private static bindRepositories({ bind }: ContainerModuleLoadOptions): void {
        bind(ACCOUNT_STORE)
            .toResolvedValue(() => new AccountStoreInMemory())
            .inSingletonScope();
        bind(ACCOUNT_REPOSITORY)
            .toResolvedValue((store: AccountStoreInMemory) => new AccountRepositoryInMemory(store), [ACCOUNT_STORE])
            .inSingletonScope();
        bind(WANTED_ITEM_DAO)
            .toResolvedValue((database: DrizzleDatabase) => new WantedItemDaoDrizzle(database), [DATABASE])
            .inSingletonScope();
        bind(WANTED_ITEM_REPO_DAO_IMPL)
            .toResolvedValue(
                (dao: WantedItemDao, clock: Clock) => new WantedItemRepositoryDaoImpl(dao, clock),
                [WANTED_ITEM_DAO, CLOCK],
            )
            .inSingletonScope();
        bind(WANTED_ITEM_CACHE)
            .toResolvedValue(
                (persisted: WantedItemRepository) => new WantedItemRepositoryCached(persisted),
                [WANTED_ITEM_REPO_DAO_IMPL],
            )
            .inSingletonScope();
        bind(WANTED_ITEM_REPOSITORY).toService(WANTED_ITEM_CACHE);
    }

    private static bindWantedItemHandlers({ bind }: ContainerModuleLoadOptions): void {
        bind(USER_CURRENCY_CONVERTER)
            .toResolvedValue(() => new UserCurrencyConverter(new CurrencyConverter()))
            .inSingletonScope();
        bind(ADD_WANTED_ITEM_HANDLER)
            .toResolvedValue(
                (
                    repo: WantedItemRepository.FindByName & WantedItemRepository.Save,
                    clock: Clock,
                    converter: UserCurrencyConverter,
                ) => new AddWantedItemCommandHandler(repo, clock, converter),
                [WANTED_ITEM_REPOSITORY, CLOCK, USER_CURRENCY_CONVERTER],
            )
            .inSingletonScope();
        bind(EDIT_WANTED_ITEM_HANDLER)
            .toResolvedValue(
                (repo: WantedItemRepository.FindByName & WantedItemRepository.Save, converter: UserCurrencyConverter) =>
                    new EditWantedItemCommandHandler(repo, converter),
                [WANTED_ITEM_REPOSITORY, USER_CURRENCY_CONVERTER],
            )
            .inSingletonScope();
        bind(REMOVE_WANTED_ITEM_HANDLER)
            .toResolvedValue(
                (repo: WantedItemRepository.FindByName & WantedItemRepository.Remove) =>
                    new RemoveWantedItemCommandHandler(repo),
                [WANTED_ITEM_REPOSITORY],
            )
            .inSingletonScope();
        bind(TOGGLE_WANTED_ITEM_HANDLER)
            .toResolvedValue(
                (repo: WantedItemRepository.FindByName & WantedItemRepository.Save) =>
                    new ToggleWantedItemCommandHandler(repo),
                [WANTED_ITEM_REPOSITORY],
            )
            .inSingletonScope();
        bind(EVALUATE_ITEM_HANDLER)
            .toResolvedValue(
                (
                    pauses: BiddingPauseRepository,
                    repo: WantedItemRepository.FindByName,
                    logger: Logger,
                    bus: EventBus,
                    tally: EvaluationTally,
                    journal: AuctionJournal,
                    news: EvaluationNews,
                ) => new EvaluateItemCommandHandler(pauses, repo, logger, bus, tally, journal, news),
                [
                    BIDDING_PAUSE_REPOSITORY,
                    WANTED_ITEM_REPOSITORY,
                    LOGGER,
                    EVENT_BUS,
                    EVALUATION_TALLY,
                    AUCTION_JOURNAL,
                    EVALUATION_NEWS,
                ],
            )
            .inSingletonScope();
    }

    private static bindAuctionHandlers({ bind }: ContainerModuleLoadOptions): void {
        bind(DEFERRED_COMMAND_BUS)
            .toDynamicValue((context) => ({ dispatch: (command) => context.get(COMMAND_BUS).dispatch(command) }))
            .inSingletonScope();
        bind(BID_RETRIES)
            .toDynamicValue((context) => {
                const dispatcher: CommandDispatcher = {
                    dispatch: (command, fields) => context.get(COMMAND_DISPATCHER).dispatch(command, fields),
                };
                return new BidRetriesTimerAdapter(dispatcher, context.get(BIDDING_TIMER), context.get(BIDDING_CLOCK));
            })
            .inSingletonScope();
        bind(PLACE_BID_HANDLER)
            .toResolvedValue(BiddingModule.createPlaceBid, [
                ACCOUNT_REPOSITORY,
                PARTICIPATION_CACHE,
                LOGGER,
                AUCTION_GATEWAY,
                EVENT_BUS,
                AUCTION_JOURNAL,
                BIDDING_CLOCK,
                ACCOUNT_CHANGES,
                DEFERRED_COMMAND_BUS,
                BID_RETRIES,
            ])
            .inSingletonScope();
        bind(WITHDRAW_ITEM_HANDLER)
            .toResolvedValue(BiddingModule.createWithdrawItem, [
                ACCOUNT_REPOSITORY,
                WITHDRAWAL_GATEWAY,
                LOGGER,
                EVENT_BUS,
                ACCOUNT_CHANGES,
            ])
            .inSingletonScope();
    }

    private static registerCommandHandlers({ bind }: ContainerModuleLoadOptions): void {
        COMMAND_HANDLERS.forEach((handler) => bind(COMMAND_HANDLER).toService(handler));
    }

    private static bindControllers({ bind }: ContainerModuleLoadOptions): void {
        bind(NEW_ITEM_CONTROLLER)
            .toResolvedValue(
                (ws: CsgWsClient, dispatcher: CommandDispatcher) => new NewItemWsController(ws, dispatcher),
                [CSG_WS_CLIENT, COMMAND_DISPATCHER],
            )
            .inSingletonScope();
        bind(AUCTION_UPDATE_CONTROLLER)
            .toResolvedValue(
                (ws: CsgWsClient, dispatcher: CommandDispatcher) => new AuctionUpdateWsController(ws, dispatcher),
                [CSG_WS_CLIENT, COMMAND_DISPATCHER],
            )
            .inSingletonScope();
    }

    private static createPlaceBid(
        ...deps: ConstructorParameters<typeof PlaceBidCommandHandler>
    ): PlaceBidCommandHandler {
        return new PlaceBidCommandHandler(...deps);
    }

    private static createWithdrawItem(
        ...deps: ConstructorParameters<typeof WithdrawItemCommandHandler>
    ): WithdrawItemCommandHandler {
        return new WithdrawItemCommandHandler(...deps);
    }
}
