import type { ContainerModuleLoadOptions } from "inversify";
import { CLOCK, COMMAND_BUS, COMMAND_HANDLER, EVENT_BUS, LOGGER } from "@/packages/external/di/packages.identifiers";
import { DATABASE } from "@/packages/external/database/database.identifiers";
import type { DrizzleDatabase } from "@/packages/external/database/drizzle-database";
import type { Clock } from "@/packages/application/clock";
import type { AuctionParticipationRepository } from "../../application/auction-participation.repository";
import type { CommandBus } from "@/packages/application/command-bus";
import type { Logger } from "@/packages/application/logger";
import type { AuctionJournal } from "../../application/auction-journal";
import { AuctionLeaver } from "../../application/end-auction-participation/auction.leaver";
import { EndParticipationsCommandHandler } from "../../application/end-auction-participation/end-participations.command-handler";
import { ParticipationEnder } from "../../application/end-auction-participation/participation.ender";
import { SweepParticipationsCommandHandler } from "../../application/end-auction-participation/sweep-participations.command-handler";
import type { AuctionParticipationDao } from "../../infrastructure/daos/auction-participation.dao";
import { AuctionParticipationRepositoryCached } from "../../infrastructure/repositories/auction-participation.repository.cached";
import { AuctionParticipationRepositoryDaoImpl } from "../../infrastructure/repositories/auction-participation.repository.dao-impl";
import { AuctionParticipationDaoDrizzle } from "../daos/auction-participation.dao.drizzle";
import {
    AUCTION_JOURNAL,
    AUCTION_LEAVER,
    AUCTION_PARTICIPATION_REPO,
    BIDDING_CLOCK,
    END_PARTICIPATIONS_HANDLER,
    PARTICIPATION_CACHE,
    PARTICIPATION_DAO,
    PARTICIPATION_ENDER,
    PARTICIPATION_REPO_DAO_IMPL,
    SWEEP_PARTICIPATIONS_HANDLER,
} from "./bidding.identifiers";

const createEnder = (...deps: ConstructorParameters<typeof ParticipationEnder>) => new ParticipationEnder(...deps);

const bindRepository = ({ bind }: ContainerModuleLoadOptions): void => {
    bind(PARTICIPATION_DAO)
        .toResolvedValue((database: DrizzleDatabase) => new AuctionParticipationDaoDrizzle(database), [DATABASE])
        .inSingletonScope();
    bind(PARTICIPATION_REPO_DAO_IMPL)
        .toResolvedValue(
            (dao: AuctionParticipationDao, clock: Clock) => new AuctionParticipationRepositoryDaoImpl(dao, clock),
            [PARTICIPATION_DAO, CLOCK],
        )
        .inSingletonScope();
    bind(PARTICIPATION_CACHE)
        .toResolvedValue(
            (persisted: AuctionParticipationRepository) => new AuctionParticipationRepositoryCached(persisted),
            [PARTICIPATION_REPO_DAO_IMPL],
        )
        .inSingletonScope();
    bind(AUCTION_PARTICIPATION_REPO).toService(PARTICIPATION_CACHE);
};

const bindEndings = ({ bind }: ContainerModuleLoadOptions): void => {
    bind(PARTICIPATION_ENDER)
        .toResolvedValue(createEnder, [AUCTION_PARTICIPATION_REPO, EVENT_BUS, AUCTION_JOURNAL, BIDDING_CLOCK, LOGGER])
        .inSingletonScope();
    bind(AUCTION_LEAVER)
        .toResolvedValue(
            (bus: CommandBus, journal: AuctionJournal, logger: Logger) => new AuctionLeaver(bus, journal, logger),
            [COMMAND_BUS, AUCTION_JOURNAL, LOGGER],
        )
        .inSingletonScope();
    bind(END_PARTICIPATIONS_HANDLER)
        .toResolvedValue(
            (repository: AuctionParticipationRepository, ender: ParticipationEnder) =>
                new EndParticipationsCommandHandler(repository, ender),
            [AUCTION_PARTICIPATION_REPO, PARTICIPATION_ENDER],
        )
        .inSingletonScope();
    bind(SWEEP_PARTICIPATIONS_HANDLER)
        .toResolvedValue(
            (repository: AuctionParticipationRepository, ender: ParticipationEnder, clock: Clock) =>
                new SweepParticipationsCommandHandler(repository, ender, clock),
            [AUCTION_PARTICIPATION_REPO, PARTICIPATION_ENDER, BIDDING_CLOCK],
        )
        .inSingletonScope();
    bind(COMMAND_HANDLER).toService(END_PARTICIPATIONS_HANDLER);
    bind(COMMAND_HANDLER).toService(SWEEP_PARTICIPATIONS_HANDLER);
};

export const bindParticipations = (options: ContainerModuleLoadOptions): void => {
    bindRepository(options);
    bindEndings(options);
};
