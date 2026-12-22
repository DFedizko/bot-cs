import type { AuctionLeaver } from "../../application/end-auction-participation/auction.leaver";
import { OnMaxBidPassedLeaveAuction } from "../../application/end-auction-participation/on-max-bid-passed-leave-auction";
import type { ContainerModuleLoadOptions } from "inversify";
import { ASYNC_EVENT_BUS, COMMAND_BUS, EVENT_LISTENER, LOGGER } from "@/packages/external/di/packages.identifiers";
import type { EventBus } from "@/packages/application/event-bus";
import type { CommandBus } from "@/packages/application/command-bus";
import type { Logger } from "@/packages/application/logger";
import type { AuctionParticipationRepository } from "../../application/auction-participation.repository";
import { OnItemApprovedInAuctionPlaceBid } from "../../application/place-bid/on-item-approved-in-auction-place-bid";
import { OnItemApprovedOffAuctionWithdraw } from "../../application/withdraw-item/on-item-approved-off-auction-withdraw";
import { OnOutbidCounterBid } from "../../application/place-bid/on-outbid-counter-bid";
import { OnBidPlacedAnnounceAttempt } from "../../application/place-bid/on-bid-placed-announce-attempt";
import { OnItemWithdrawnAnnounceAttempt } from "../../application/withdraw-item/on-item-withdrawn-announce-attempt";
import {
    AUCTION_LEAVER,
    AUCTION_PARTICIPATION_REPO,
    ON_APPROVED_IN_AUCTION,
    ON_APPROVED_OFF_AUCTION,
    ON_BID_PLACED,
    ON_ITEM_WITHDRAWN,
    ON_MAX_BID_PASSED,
    ON_OUTBID,
} from "./bidding.identifiers";

const CORE_EVENT_LISTENERS = [
    ON_APPROVED_IN_AUCTION,
    ON_OUTBID,
    ON_MAX_BID_PASSED,
    ON_APPROVED_OFF_AUCTION,
    ON_BID_PLACED,
    ON_ITEM_WITHDRAWN,
];

export const bindCoreListeners = ({ bind }: ContainerModuleLoadOptions): void => {
    bind(ON_APPROVED_IN_AUCTION)
        .toResolvedValue((bus: CommandBus) => new OnItemApprovedInAuctionPlaceBid(bus), [COMMAND_BUS])
        .inSingletonScope();
    bind(ON_APPROVED_OFF_AUCTION)
        .toResolvedValue((bus: CommandBus) => new OnItemApprovedOffAuctionWithdraw(bus), [COMMAND_BUS])
        .inSingletonScope();
    bind(ON_OUTBID)
        .toResolvedValue(
            (repo: AuctionParticipationRepository, logger: Logger, bus: CommandBus, leaver: AuctionLeaver) =>
                new OnOutbidCounterBid(repo, logger, bus, leaver),
            [AUCTION_PARTICIPATION_REPO, LOGGER, COMMAND_BUS, AUCTION_LEAVER],
        )
        .inSingletonScope();
    bind(ON_MAX_BID_PASSED)
        .toResolvedValue((leaver: AuctionLeaver) => new OnMaxBidPassedLeaveAuction(leaver), [AUCTION_LEAVER])
        .inSingletonScope();
    bind(ON_BID_PLACED)
        .toResolvedValue((bus: EventBus) => new OnBidPlacedAnnounceAttempt(bus), [ASYNC_EVENT_BUS])
        .inSingletonScope();
    bind(ON_ITEM_WITHDRAWN)
        .toResolvedValue((bus: EventBus) => new OnItemWithdrawnAnnounceAttempt(bus), [ASYNC_EVENT_BUS])
        .inSingletonScope();
    CORE_EVENT_LISTENERS.forEach((listener) => bind(EVENT_LISTENER).toService(listener));
};
