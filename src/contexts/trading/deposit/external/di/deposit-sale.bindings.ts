import type { ContainerModuleLoadOptions } from "inversify";
import { ASYNC_EVENT_BUS, CLOCK, COMMAND_HANDLER, LOGGER } from "@/packages/external/di/packages.identifiers";
import type { EventBus } from "@/packages/application/event-bus";
import type { Clock } from "@/packages/application/clock";
import type { Logger } from "@/packages/application/logger";
import type { ActiveDepositsGateway } from "../../application/active-deposits.gateway";
import type { OwnAccount } from "../../application/own-account";
import type { SaleProgress } from "../../application/sale-progress";
import { PublishItemSoldCommandHandler } from "../../application/publish-item-sold/publish-item-sold.command-handler";
import { ACTIVE_DEPOSITS_GATEWAY, OWN_ACCOUNT, PUBLISH_ITEM_SOLD_HANDLER, SALE_PROGRESS } from "./deposit.identifiers";

const SALE_HANDLERS = [PUBLISH_ITEM_SOLD_HANDLER];

export const bindSaleSteps = ({ bind }: ContainerModuleLoadOptions): void => {
    bind(PUBLISH_ITEM_SOLD_HANDLER)
        .toResolvedValue(
            (
                account: OwnAccount,
                deposits: ActiveDepositsGateway,
                progress: SaleProgress,
                bus: EventBus,
                clock: Clock,
                logger: Logger,
            ) => new PublishItemSoldCommandHandler(account, deposits, progress, bus, clock, logger),
            [OWN_ACCOUNT, ACTIVE_DEPOSITS_GATEWAY, SALE_PROGRESS, ASYNC_EVENT_BUS, CLOCK, LOGGER],
        )
        .inSingletonScope();
    SALE_HANDLERS.forEach((handler) => bind(COMMAND_HANDLER).toService(handler));
};
