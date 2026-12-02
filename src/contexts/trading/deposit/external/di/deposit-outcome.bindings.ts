import type { ContainerModuleLoadOptions } from "inversify";
import { ASYNC_EVENT_BUS, COMMAND_HANDLER, LOGGER } from "@/packages/external/di/packages.identifiers";
import type { EventBus } from "@/packages/application/event-bus";
import type { Logger } from "@/packages/application/logger";
import type { OwnAccount } from "../../application/own-account";
import type { SaleProgress } from "../../application/sale-progress";
import { AnnounceDepositCreditCommandHandler } from "../../application/announce-deposit-credit/announce-deposit-credit.command-handler";
import { AlertDepositOutcomeCommandHandler } from "../../application/alert-deposit-outcome/alert-deposit-outcome.command-handler";
import {
    ALERT_DEPOSIT_OUTCOME_HANDLER,
    ANNOUNCE_DEPOSIT_CREDIT_HANDLER,
    OWN_ACCOUNT,
    SALE_PROGRESS,
} from "./deposit.identifiers";

const OUTCOME_HANDLERS = [ANNOUNCE_DEPOSIT_CREDIT_HANDLER, ALERT_DEPOSIT_OUTCOME_HANDLER];

export const bindOutcomeSteps = ({ bind }: ContainerModuleLoadOptions): void => {
    bind(ANNOUNCE_DEPOSIT_CREDIT_HANDLER)
        .toResolvedValue(
            (account: OwnAccount, progress: SaleProgress, bus: EventBus) =>
                new AnnounceDepositCreditCommandHandler(account, progress, bus),
            [OWN_ACCOUNT, SALE_PROGRESS, ASYNC_EVENT_BUS],
        )
        .inSingletonScope();
    bind(ALERT_DEPOSIT_OUTCOME_HANDLER)
        .toResolvedValue(
            (account: OwnAccount, progress: SaleProgress, logger: Logger) =>
                new AlertDepositOutcomeCommandHandler(account, progress, logger),
            [OWN_ACCOUNT, SALE_PROGRESS, LOGGER],
        )
        .inSingletonScope();
    OUTCOME_HANDLERS.forEach((handler) => bind(COMMAND_HANDLER).toService(handler));
};
