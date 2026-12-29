import type { ContainerModuleLoadOptions } from "inversify";
import type { Clock } from "@/packages/application/clock";
import type { EventBus } from "@/packages/application/event-bus";
import type { Logger } from "@/packages/application/logger";
import { DATABASE } from "@/packages/external/database/database.identifiers";
import type { DrizzleDatabase } from "@/packages/external/database/drizzle-database";
import { ASYNC_EVENT_BUS, COMMAND_HANDLER, LOGGER } from "@/packages/external/di/packages.identifiers";
import { AnnouncePauseCommandHandler } from "../../application/announce-pause/announce-pause.command-handler";
import type { BiddingPauseRepository } from "../../application/bidding-pause.repository";
import { ToggleBiddingCommandHandler } from "../../application/toggle-bidding/toggle-bidding.command-handler";
import type { BiddingPauseDao } from "../../infrastructure/daos/bidding-pause.dao";
import { BiddingPauseRepositoryCached } from "../../infrastructure/repositories/bidding-pause.repository.cached";
import { BiddingPauseDaoDrizzle } from "../daos/bidding-pause.dao.drizzle";
import {
    ACCOUNT_REPOSITORY,
    ANNOUNCE_PAUSE_HANDLER,
    BIDDING_CLOCK,
    BIDDING_PAUSE_CACHE,
    BIDDING_PAUSE_DAO,
    BIDDING_PAUSE_REPOSITORY,
    TOGGLE_BIDDING_HANDLER,
} from "./bidding.identifiers";

const createToggle = (...deps: ConstructorParameters<typeof ToggleBiddingCommandHandler>) =>
    new ToggleBiddingCommandHandler(...deps);

const bindRepository = ({ bind }: ContainerModuleLoadOptions): void => {
    bind(BIDDING_PAUSE_DAO)
        .toResolvedValue((database: DrizzleDatabase) => new BiddingPauseDaoDrizzle(database), [DATABASE])
        .inSingletonScope();
    bind(BIDDING_PAUSE_CACHE)
        .toResolvedValue(
            (dao: BiddingPauseDao, logger: Logger) => new BiddingPauseRepositoryCached(dao, logger),
            [BIDDING_PAUSE_DAO, LOGGER],
        )
        .inSingletonScope();
    bind(BIDDING_PAUSE_REPOSITORY).toService(BIDDING_PAUSE_CACHE);
};

const bindHandlers = ({ bind }: ContainerModuleLoadOptions): void => {
    bind(TOGGLE_BIDDING_HANDLER)
        .toResolvedValue(createToggle, [
            ACCOUNT_REPOSITORY,
            BIDDING_PAUSE_REPOSITORY,
            ASYNC_EVENT_BUS,
            BIDDING_CLOCK,
            LOGGER,
        ])
        .inSingletonScope();
    bind(ANNOUNCE_PAUSE_HANDLER)
        .toResolvedValue(
            (pauses: BiddingPauseRepository, bus: EventBus, clock: Clock) =>
                new AnnouncePauseCommandHandler(pauses, bus, clock),
            [BIDDING_PAUSE_REPOSITORY, ASYNC_EVENT_BUS, BIDDING_CLOCK],
        )
        .inSingletonScope();
    [TOGGLE_BIDDING_HANDLER, ANNOUNCE_PAUSE_HANDLER].forEach((handler) => bind(COMMAND_HANDLER).toService(handler));
};

export const bindBiddingPause = (options: ContainerModuleLoadOptions): void => {
    bindRepository(options);
    bindHandlers(options);
};
