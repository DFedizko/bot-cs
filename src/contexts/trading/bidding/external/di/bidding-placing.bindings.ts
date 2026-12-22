import type { ContainerModuleLoadOptions } from "inversify";
import { EVENT_BUS, LOGGER } from "@/packages/external/di/packages.identifiers";
import type { Logger } from "@/packages/application/logger";
import { BidsInFlight } from "../../application/bids-in-flight";
import { AuctionJoiner } from "../../application/place-bid/auction.joiner";
import { BidConfirmer } from "../../application/place-bid/bid.confirmer";
import { BidLog } from "../../application/place-bid/bid.log";
import { BidPlacer } from "../../application/place-bid/bid.placer";
import { PlaceBidCommandHandler } from "../../application/place-bid/place-bid.command-handler";
import {
    ACCOUNT_CHANGES,
    ACCOUNT_REPOSITORY,
    AUCTION_GATEWAY,
    AUCTION_JOINER,
    AUCTION_JOURNAL,
    AUCTION_PARTICIPATION_REPO,
    BID_CONFIRMER,
    BID_LOG,
    BID_PLACER,
    BIDDING_CLOCK,
    BIDS_IN_FLIGHT,
    PLACE_BID_HANDLER,
    RIVAL_BID_ANSWERER,
} from "./bidding.identifiers";

const createConfirmer = (...deps: ConstructorParameters<typeof BidConfirmer>) => new BidConfirmer(...deps);
const createPlacer = (...deps: ConstructorParameters<typeof BidPlacer>) => new BidPlacer(...deps);
const createJoiner = (...deps: ConstructorParameters<typeof AuctionJoiner>) => new AuctionJoiner(...deps);
const createHandler = (...deps: ConstructorParameters<typeof PlaceBidCommandHandler>) =>
    new PlaceBidCommandHandler(...deps);

const bindCollaborators = ({ bind }: ContainerModuleLoadOptions): void => {
    bind(BIDS_IN_FLIGHT)
        .toResolvedValue(() => new BidsInFlight())
        .inSingletonScope();
    bind(BID_LOG)
        .toResolvedValue((logger: Logger) => new BidLog(logger), [LOGGER])
        .inSingletonScope();
    bind(BID_CONFIRMER)
        .toResolvedValue(createConfirmer, [AUCTION_GATEWAY, AUCTION_JOURNAL, BID_LOG])
        .inSingletonScope();
    bind(AUCTION_JOINER)
        .toResolvedValue(createJoiner, [AUCTION_PARTICIPATION_REPO, BIDDING_CLOCK, BID_LOG])
        .inSingletonScope();
};

export const bindBidPlacing = (options: ContainerModuleLoadOptions): void => {
    bindCollaborators(options);
    options
        .bind(BID_PLACER)
        .toResolvedValue(createPlacer, [
            ACCOUNT_REPOSITORY,
            AUCTION_PARTICIPATION_REPO,
            AUCTION_GATEWAY,
            BID_CONFIRMER,
            BIDS_IN_FLIGHT,
            EVENT_BUS,
            BID_LOG,
        ])
        .inSingletonScope();
    options
        .bind(PLACE_BID_HANDLER)
        .toResolvedValue(createHandler, [
            ACCOUNT_REPOSITORY,
            BID_PLACER,
            AUCTION_JOINER,
            BIDS_IN_FLIGHT,
            RIVAL_BID_ANSWERER,
            EVENT_BUS,
            ACCOUNT_CHANGES,
        ])
        .inSingletonScope();
};
