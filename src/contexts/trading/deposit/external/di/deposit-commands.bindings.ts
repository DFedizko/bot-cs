import type { ContainerModuleLoadOptions } from "inversify";
import { ASYNC_EVENT_BUS, COMMAND_HANDLER } from "@/packages/external/di/packages.identifiers";
import type { EventBus } from "@/packages/application/event-bus";
import type { DepositActionsGateway } from "../../application/deposit-actions.gateway";
import type { OwnAccount } from "../../application/own-account";
import { DepositItemsCommandHandler } from "../../application/deposit-items/deposit-items.command-handler";
import { UpdateDepositPriceCommandHandler } from "../../application/update-deposit-price/update-deposit-price.command-handler";
import { CancelDepositCommandHandler } from "../../application/cancel-deposit/cancel-deposit.command-handler";
import { SellDepositNowCommandHandler } from "../../application/sell-deposit-now/sell-deposit-now.command-handler";
import {
    CANCEL_DEPOSIT_HANDLER,
    DEPOSIT_ACTIONS_GATEWAY,
    DEPOSIT_ITEMS_HANDLER,
    OWN_ACCOUNT,
    SELL_DEPOSIT_NOW_HANDLER,
    UPDATE_DEPOSIT_PRICE_HANDLER,
} from "./deposit.identifiers";

const LISTING_HANDLERS = [
    DEPOSIT_ITEMS_HANDLER,
    UPDATE_DEPOSIT_PRICE_HANDLER,
    CANCEL_DEPOSIT_HANDLER,
    SELL_DEPOSIT_NOW_HANDLER,
];

export const bindListingCommands = ({ bind }: ContainerModuleLoadOptions): void => {
    bind(DEPOSIT_ITEMS_HANDLER)
        .toResolvedValue(
            (account: OwnAccount, gateway: DepositActionsGateway, bus: EventBus) =>
                new DepositItemsCommandHandler(account, gateway, bus),
            [OWN_ACCOUNT, DEPOSIT_ACTIONS_GATEWAY, ASYNC_EVENT_BUS],
        )
        .inSingletonScope();
    bind(UPDATE_DEPOSIT_PRICE_HANDLER)
        .toResolvedValue(
            (account: OwnAccount, gateway: DepositActionsGateway) =>
                new UpdateDepositPriceCommandHandler(account, gateway),
            [OWN_ACCOUNT, DEPOSIT_ACTIONS_GATEWAY],
        )
        .inSingletonScope();
    bind(CANCEL_DEPOSIT_HANDLER)
        .toResolvedValue(
            (account: OwnAccount, gateway: DepositActionsGateway) => new CancelDepositCommandHandler(account, gateway),
            [OWN_ACCOUNT, DEPOSIT_ACTIONS_GATEWAY],
        )
        .inSingletonScope();
    bind(SELL_DEPOSIT_NOW_HANDLER)
        .toResolvedValue(
            (account: OwnAccount, gateway: DepositActionsGateway) => new SellDepositNowCommandHandler(account, gateway),
            [OWN_ACCOUNT, DEPOSIT_ACTIONS_GATEWAY],
        )
        .inSingletonScope();
    LISTING_HANDLERS.forEach((handler) => bind(COMMAND_HANDLER).toService(handler));
};
