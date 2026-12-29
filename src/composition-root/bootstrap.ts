import type { Container } from "inversify";
import {
    API_REFERENCE_CONTROLLER,
    ASYNC_EVENT_BUS,
    ASYNC_EVENT_LISTENER,
    COMMAND_BUS,
    ENV,
    EVENT_BUS,
    EVENT_LISTENER,
    HEALTH_CONTROLLER,
    HTTP_CONTROLLER,
    HTTP_SERVER,
    LOGGER,
    OBSERVABILITY_PROBE,
    TERMINAL,
    UNHANDLED_ERROR_TRAP,
} from "@/packages/external/di/packages.identifiers";
import type { EventBus } from "@/packages/application/event-bus";
import type { EventListener } from "@/packages/application/event-listener";
import type { Identifier } from "@/packages/external/di/identifier";
import {
    INIT_CSG_SESSION,
    MARKET_CONNECTION,
    SOCKET_METADATA,
} from "@/contexts/trading/shared/external/di/trading-shared.identifiers";
import { DATABASE_STARTUP } from "@/packages/external/database/database.identifiers";
import {
    ACCOUNT_SYNC_STARTUP,
    AUCTION_UPDATE_CONTROLLER,
    BIDDING_PAUSE_CACHE,
    DELETED_ITEM_CONTROLLER,
    EVALUATION_TALLY,
    NEW_ITEM_CONTROLLER,
    PARTICIPATION_CACHE,
    PARTICIPATIONS_STARTUP,
    WANTED_ITEM_CACHE,
} from "@/contexts/trading/bidding/external/di/bidding.identifiers";
import {
    ACTIVE_WITHDRAWALS_CONTROLLER,
    TRACKING_STARTUP,
    SALE_OFFERS_STARTUP_CONTROLLER,
    SALE_TRADE_STATUS_CONTROLLER,
    TRADE_STATUS_CONTROLLER,
} from "@/contexts/delivery/external/di/delivery.identifiers";
import {
    DEPOSITS_STARTUP_CONTROLLER,
    DEPOSITS_WS_CONTROLLER,
    RAW_CSG_CAPTURE_CONTROLLER,
} from "@/contexts/trading/deposit/external/di/deposit.identifiers";
import { TRADE_RECONCILIATION_STARTUP } from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { CATALOG_LOADING_CONTROLLER } from "@/contexts/catalog/external/di/catalog.identifiers";
import { APP_LOG_EVENTS } from "./app.log-events";
import { StartupAnnouncer } from "./startup-announcer";
import { StartupUrls } from "./startup-urls";
import { AnnouncePauseCommand } from "@/contexts/trading/bidding/application/announce-pause/announce-pause.command";
import { SynchronizeAccountCommand } from "@/contexts/trading/bidding/application/synchronize-account/synchronize-account.command";

export class Bootstrap {
    constructor(private readonly container: Container) {}

    async run(): Promise<void> {
        this.container.get(UNHANDLED_ERROR_TRAP).install();
        await this.prepareStorage();
        await this.subscribe(EVENT_LISTENER, EVENT_BUS);
        await this.subscribe(ASYNC_EVENT_LISTENER, ASYNC_EVENT_BUS);
        await this.startHttpServer();
        await this.startCatalogLoading();
        const commandBus = await this.container.getAsync(COMMAND_BUS);
        const { user } = await this.container.getAsync(SOCKET_METADATA);
        await commandBus.dispatch(new AnnouncePauseCommand(user.id));
        await this.container.getAsync(MARKET_CONNECTION);
        await this.container.getAsync(INIT_CSG_SESSION);
        await commandBus.dispatch(new SynchronizeAccountCommand(user.id, user.steam_name, user.balance));
        await this.container.getAsync(NEW_ITEM_CONTROLLER);
        await this.container.getAsync(AUCTION_UPDATE_CONTROLLER);
        await this.container.getAsync(DELETED_ITEM_CONTROLLER);
        await (await this.container.getAsync(PARTICIPATIONS_STARTUP)).start(user.id);
        (await this.container.getAsync(ACCOUNT_SYNC_STARTUP)).start(user.id);
        await this.startDeliveryTracking(user.id);
        await this.startTradeTracking(user.id);
        await this.startDepositTracking(user.id);
        await this.startTradeReconciliation(user.id);
        await this.startRawCsgCapture();
        this.container.get(EVALUATION_TALLY).start();
        this.announceStart(user.id);
        this.container.get(HEALTH_CONTROLLER).markReady();
    }

    async stop(signal: string): Promise<void> {
        const logger = this.container.get(LOGGER);
        logger.info(APP_LOG_EVENTS.STOPPING, { signal });
        await logger.flush();
    }

    private announceStart(accountId: number): void {
        const { NODE_ENV: nodeEnv, HTTP_PORT: httpPort } = this.container.get(ENV);
        this.container.get(LOGGER).info(APP_LOG_EVENTS.STARTED, { accountId, nodeEnv, httpPort });
    }

    private async prepareStorage(): Promise<void> {
        await (await this.container.getAsync(DATABASE_STARTUP)).prepare();
        await (await this.container.getAsync(WANTED_ITEM_CACHE)).load();
        await (await this.container.getAsync(BIDDING_PAUSE_CACHE)).load();
        await (await this.container.getAsync(PARTICIPATION_CACHE)).load();
    }

    private async subscribe(listenerId: Identifier<EventListener>, busId: Identifier<EventBus>): Promise<void> {
        const listeners = await this.container.getAllAsync(listenerId, { optional: true });
        (await this.container.getAsync(busId)).addSubscribers(listeners);
    }

    private async startCatalogLoading(): Promise<void> {
        const controller = await this.container.getAsync(CATALOG_LOADING_CONTROLLER);
        void controller.start();
    }

    private async startDeliveryTracking(accountId: number): Promise<void> {
        await this.container.getAsync(TRADE_STATUS_CONTROLLER);
        await (await this.container.getAsync(ACTIVE_WITHDRAWALS_CONTROLLER)).resume(accountId);
        await this.container.getAsync(SALE_TRADE_STATUS_CONTROLLER);
        void (await this.container.getAsync(SALE_OFFERS_STARTUP_CONTROLLER)).resume(accountId);
    }

    private async startTradeTracking(accountId: number): Promise<void> {
        void (await this.container.getAsync(TRACKING_STARTUP)).start(accountId);
    }

    private async startDepositTracking(accountId: number): Promise<void> {
        await this.container.getAsync(DEPOSITS_WS_CONTROLLER);
        await (await this.container.getAsync(DEPOSITS_STARTUP_CONTROLLER)).resume(accountId);
    }

    private async startTradeReconciliation(accountId: number): Promise<void> {
        void (await this.container.getAsync(TRADE_RECONCILIATION_STARTUP)).start(accountId);
    }

    private async startRawCsgCapture(): Promise<void> {
        if (this.container.isBound(RAW_CSG_CAPTURE_CONTROLLER))
            await this.container.getAsync(RAW_CSG_CAPTURE_CONTROLLER);
    }

    private async startHttpServer(): Promise<void> {
        await this.container.getAllAsync(HTTP_CONTROLLER);
        const httpServer = await this.container.getAsync(HTTP_SERVER);
        httpServer.listen(this.container.get(ENV).HTTP_PORT);
        this.announceUrls();
    }

    private announceUrls(): void {
        const urls = StartupUrls.of(this.container.get(ENV), this.container.isBound(API_REFERENCE_CONTROLLER));
        const announcer = new StartupAnnouncer(this.container.get(TERMINAL), this.container.get(OBSERVABILITY_PROBE));
        void announcer.announce(urls);
    }
}
