import type { ContainerModuleLoadOptions } from "inversify";
import { COMMAND_BUS, EVENT_LISTENER, LOGGER } from "@/packages/external/di/packages.identifiers";
import type { CommandBus } from "@/packages/application/command-bus";
import type { Logger } from "@/packages/application/logger";
import type { AuctionParticipationRepository } from "../../application/auction-participation.repository";
import { OnItemApprovedInAuctionPlaceBid } from "../../application/place-bid/on-item-approved-in-auction-place-bid";
import { OnItemApprovedOffAuctionWithdraw } from "../../application/withdraw-item/on-item-approved-off-auction-withdraw";
import { OnOutbidCounterBid } from "../../application/place-bid/on-outbid-counter-bid";
import {
    AUCTION_PARTICIPATION_REPO,
    ON_APPROVED_IN_AUCTION,
    ON_APPROVED_OFF_AUCTION,
    ON_OUTBID,
} from "./bidding.identifiers";

const CORE_EVENT_LISTENERS = [ON_APPROVED_IN_AUCTION, ON_OUTBID, ON_APPROVED_OFF_AUCTION];

export const bindCoreListeners = ({ bind }: ContainerModuleLoadOptions): void => {
    bind(ON_APPROVED_IN_AUCTION)
        .toResolvedValue((bus: CommandBus) => new OnItemApprovedInAuctionPlaceBid(bus), [COMMAND_BUS])
        .inSingletonScope();
    bind(ON_APPROVED_OFF_AUCTION)
        .toResolvedValue((bus: CommandBus) => new OnItemApprovedOffAuctionWithdraw(bus), [COMMAND_BUS])
        .inSingletonScope();
    bind(ON_OUTBID)
        .toResolvedValue(
            (repo: AuctionParticipationRepository, logger: Logger, bus: CommandBus) =>
                new OnOutbidCounterBid(repo, logger, bus),
            [AUCTION_PARTICIPATION_REPO, LOGGER, COMMAND_BUS],
        )
        .inSingletonScope();
    CORE_EVENT_LISTENERS.forEach((listener) => bind(EVENT_LISTENER).toService(listener));
};
