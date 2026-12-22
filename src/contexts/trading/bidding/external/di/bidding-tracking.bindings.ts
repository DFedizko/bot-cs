import type { ContainerModuleLoadOptions } from "inversify";
import {
    ASYNC_EVENT_LISTENER,
    COMMAND_BUS,
    COMMAND_DISPATCHER,
    COMMAND_HANDLER,
    EVENT_BUS,
    LOGGER,
} from "@/packages/external/di/packages.identifiers";
import type { CommandBus } from "@/packages/application/command-bus";
import type { EventBus } from "@/packages/application/event-bus";
import type { Logger } from "@/packages/application/logger";
import type { CommandDispatcher } from "@/packages/infrastructure/command-bus/command-dispatcher";
import type { Timer } from "@/packages/infrastructure/deferred-command/timer";
import { PurchaseConfirmedEvent } from "@/contexts/shared-kernel/events/purchase-confirmed.event";
import { PurchaseEndedEvent } from "@/contexts/shared-kernel/events/purchase-ended.event";
import { CSG_WS_CLIENT } from "@/contexts/trading/shared/external/di/trading-shared.identifiers";
import type { CsgWsClient } from "@/contexts/trading/shared/infrastructure/csgoempire/csg.ws-client";
import type { AccountChanges } from "../../application/account-changes";
import type { AccountRepository } from "../../application/account.repository";
import { OnPurchaseEndParticipation } from "../../application/end-auction-participation/on-purchase-end-participation";
import { ResumeParticipationsCommandHandler } from "../../application/resume-participations/resume-participations.command-handler";
import { RivalBidAnswerer } from "../../application/track-auction-update/rival-bid.answerer";
import { TrackAuctionUpdateCommandHandler } from "../../application/track-auction-update/track-auction-update.command-handler";
import { DeletedItemWsController } from "../../infrastructure/controllers/deleted-item.ws-controller";
import { ParticipationsStartup } from "../../infrastructure/controllers/participations.startup";
import {
    ACCOUNT_CHANGES,
    ACCOUNT_REPOSITORY,
    AUCTION_GATEWAY,
    AUCTION_JOURNAL,
    AUCTION_PARTICIPATION_REPO,
    BIDDING_CLOCK,
    BIDDING_TIMER,
    DELETED_ITEM_CONTROLLER,
    ON_CONFIRMED_END_PARTICIPATION,
    ON_ENDED_END_PARTICIPATION,
    PARTICIPATION_ENDER,
    PARTICIPATIONS_STARTUP,
    RESUME_PARTICIPATIONS_HANDLER,
    RIVAL_BID_ANSWERER,
    TRACK_AUCTION_HANDLER,
} from "./bidding.identifiers";

const createTracker = (...deps: ConstructorParameters<typeof TrackAuctionUpdateCommandHandler>) =>
    new TrackAuctionUpdateCommandHandler(...deps);
const createResumer = (...deps: ConstructorParameters<typeof ResumeParticipationsCommandHandler>) =>
    new ResumeParticipationsCommandHandler(...deps);

const bindHandlers = ({ bind }: ContainerModuleLoadOptions): void => {
    bind(RIVAL_BID_ANSWERER)
        .toResolvedValue(
            (accounts: AccountRepository, bus: EventBus, logger: Logger, changes: AccountChanges) =>
                new RivalBidAnswerer(accounts, bus, logger, changes),
            [ACCOUNT_REPOSITORY, EVENT_BUS, LOGGER, ACCOUNT_CHANGES],
        )
        .inSingletonScope();
    bind(TRACK_AUCTION_HANDLER)
        .toResolvedValue(createTracker, [
            ACCOUNT_REPOSITORY,
            AUCTION_PARTICIPATION_REPO,
            RIVAL_BID_ANSWERER,
            AUCTION_JOURNAL,
        ])
        .inSingletonScope();
    bind(RESUME_PARTICIPATIONS_HANDLER)
        .toResolvedValue(createResumer, [
            ACCOUNT_REPOSITORY,
            AUCTION_PARTICIPATION_REPO,
            AUCTION_GATEWAY,
            RIVAL_BID_ANSWERER,
            PARTICIPATION_ENDER,
            AUCTION_JOURNAL,
            BIDDING_CLOCK,
            LOGGER,
        ])
        .inSingletonScope();
    bind(COMMAND_HANDLER).toService(TRACK_AUCTION_HANDLER);
    bind(COMMAND_HANDLER).toService(RESUME_PARTICIPATIONS_HANDLER);
};

const bindPurchaseListeners = ({ bind }: ContainerModuleLoadOptions): void => {
    bind(ON_CONFIRMED_END_PARTICIPATION)
        .toResolvedValue(
            (bus: CommandBus) => new OnPurchaseEndParticipation(PurchaseConfirmedEvent.EVENT_NAME, bus),
            [COMMAND_BUS],
        )
        .inSingletonScope();
    bind(ON_ENDED_END_PARTICIPATION)
        .toResolvedValue(
            (bus: CommandBus) => new OnPurchaseEndParticipation(PurchaseEndedEvent.EVENT_NAME, bus),
            [COMMAND_BUS],
        )
        .inSingletonScope();
    bind(ASYNC_EVENT_LISTENER).toService(ON_CONFIRMED_END_PARTICIPATION);
    bind(ASYNC_EVENT_LISTENER).toService(ON_ENDED_END_PARTICIPATION);
};

const bindControllers = ({ bind }: ContainerModuleLoadOptions): void => {
    bind(DELETED_ITEM_CONTROLLER)
        .toResolvedValue(
            (ws: CsgWsClient, dispatcher: CommandDispatcher) => new DeletedItemWsController(ws, dispatcher),
            [CSG_WS_CLIENT, COMMAND_DISPATCHER],
        )
        .inSingletonScope();
    bind(PARTICIPATIONS_STARTUP)
        .toResolvedValue(
            (bus: CommandBus, dispatcher: CommandDispatcher, timer: Timer, logger: Logger) =>
                new ParticipationsStartup(bus, dispatcher, timer, logger),
            [COMMAND_BUS, COMMAND_DISPATCHER, BIDDING_TIMER, LOGGER],
        )
        .inSingletonScope();
};

export const bindAuctionTracking = (options: ContainerModuleLoadOptions): void => {
    bindHandlers(options);
    bindPurchaseListeners(options);
    bindControllers(options);
};
