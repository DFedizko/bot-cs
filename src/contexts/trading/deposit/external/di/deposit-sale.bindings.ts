import type { ContainerModuleLoadOptions } from "inversify";
import {
    ASYNC_EVENT_BUS,
    ASYNC_EVENT_LISTENER,
    CLOCK,
    COMMAND_BUS,
    COMMAND_HANDLER,
    LOGGER,
} from "@/packages/external/di/packages.identifiers";
import type { CommandBus } from "@/packages/application/command-bus";
import type { EventBus } from "@/packages/application/event-bus";
import type { Clock } from "@/packages/application/clock";
import type { Logger } from "@/packages/application/logger";
import type { ActiveDepositsGateway } from "../../application/active-deposits.gateway";
import type { OwnAccount } from "../../application/own-account";
import type { SaleProgress } from "../../application/sale-progress";
import { PublishItemSoldCommandHandler } from "../../application/publish-item-sold/publish-item-sold.command-handler";
import type { DepositActionsGateway } from "../../application/deposit-actions.gateway";
import type { RetryDelay } from "../../application/mark-sale-sent/retry-delay";
import { MarkSaleSentCommandHandler } from "../../application/mark-sale-sent/mark-sale-sent.command-handler";
import { OnSaleOfferSentMarkSent } from "../../application/mark-sale-sent/on-sale-offer-sent-mark-sent";
import { RetryDelayTimersAdapter } from "../scheduling/retry-delay.timers-adapter";
import {
    ACTIVE_DEPOSITS_GATEWAY,
    DEPOSIT_ACTIONS_GATEWAY,
    MARK_SALE_SENT_HANDLER,
    ON_SALE_OFFER_SENT,
    OWN_ACCOUNT,
    PUBLISH_ITEM_SOLD_HANDLER,
    RETRY_DELAY,
    SALE_PROGRESS,
} from "./deposit.identifiers";

const SALE_HANDLERS = [PUBLISH_ITEM_SOLD_HANDLER, MARK_SALE_SENT_HANDLER];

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
    bind(RETRY_DELAY)
        .toResolvedValue(() => new RetryDelayTimersAdapter())
        .inSingletonScope();
    bind(MARK_SALE_SENT_HANDLER)
        .toResolvedValue(
            (
                account: OwnAccount,
                deposits: ActiveDepositsGateway,
                actions: DepositActionsGateway,
                progress: SaleProgress,
                delay: RetryDelay,
                clock: Clock,
                logger: Logger,
            ) => new MarkSaleSentCommandHandler(account, deposits, actions, progress, delay, clock, logger),
            [OWN_ACCOUNT, ACTIVE_DEPOSITS_GATEWAY, DEPOSIT_ACTIONS_GATEWAY, SALE_PROGRESS, RETRY_DELAY, CLOCK, LOGGER],
        )
        .inSingletonScope();
    bind(ON_SALE_OFFER_SENT)
        .toResolvedValue((bus: CommandBus) => new OnSaleOfferSentMarkSent(bus), [COMMAND_BUS])
        .inSingletonScope();
    bind(ASYNC_EVENT_LISTENER).toService(ON_SALE_OFFER_SENT);
    SALE_HANDLERS.forEach((handler) => bind(COMMAND_HANDLER).toService(handler));
};
