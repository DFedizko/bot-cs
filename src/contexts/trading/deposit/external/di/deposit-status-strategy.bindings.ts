import type { ContainerModuleLoadOptions } from "inversify";
import { ASYNC_EVENT_BUS, COMMAND_HANDLER, LOGGER } from "@/packages/external/di/packages.identifiers";
import type { EventBus } from "@/packages/application/event-bus";
import type { Logger } from "@/packages/application/logger";
import type { StrategyHandler } from "@/packages/application/strategy/strategy-handler";
import type { SaleProgress } from "../../application/sale-progress";
import { DepositStatus } from "../../application/deposit-status";
import type { DepositStatusChange } from "../../application/track-deposit-update/deposit-status-change";
import {
    DepositStatusStrategyContext,
    type DepositStatusHandlers,
} from "../../application/track-deposit-update/deposit-status.strategy-context";
import { CreditedStatusHandler } from "../../application/track-deposit-update/credited.status-handler";
import { AlertOutcomeStatusHandler } from "../../application/track-deposit-update/alert-outcome.status-handler";
import { NoOpStatusHandler } from "../../application/track-deposit-update/no-op.status-handler";
import { UnknownStatusHandler } from "../../application/track-deposit-update/unknown.status-handler";
import type { StrategyContext } from "@/packages/application/strategy/strategy-context";
import type { OwnAccount } from "../../application/own-account";
import type { DepositReconciler } from "../../application/reconcile-deposits/deposit.reconciler";
import { TrackDepositUpdateCommandHandler } from "../../application/track-deposit-update/track-deposit-update.command-handler";
import { AlertDepositFailureCommandHandler } from "../../application/alert-deposit-failure/alert-deposit-failure.command-handler";
import {
    ALERT_DEPOSIT_FAILURE_HANDLER,
    ALERT_OUTCOME_STATUS_HANDLER,
    DEPOSIT_RECONCILER,
    OWN_ACCOUNT,
    TRACK_DEPOSIT_UPDATE_HANDLER,
    CREDITED_STATUS_HANDLER,
    DEPOSIT_STATUS_STRATEGY,
    NO_OP_STATUS_HANDLER,
    SALE_PROGRESS,
    UNKNOWN_STATUS_HANDLER,
} from "./deposit.identifiers";

type StatusHandler = StrategyHandler<DepositStatusChange>;

const handlersByStatus = (credited: StatusHandler, alert: StatusHandler, noOp: StatusHandler) =>
    ({
        [DepositStatus.ERROR]: noOp,
        [DepositStatus.PENDING]: noOp,
        [DepositStatus.RECEIVED]: noOp,
        [DepositStatus.PROCESSING]: noOp,
        [DepositStatus.SENDING]: noOp,
        [DepositStatus.CONFIRMING]: noOp,
        [DepositStatus.SENT]: noOp,
        [DepositStatus.COMPLETED]: noOp,
        [DepositStatus.DECLINED]: noOp,
        [DepositStatus.CANCELED]: noOp,
        [DepositStatus.TIMED_OUT]: alert,
        [DepositStatus.CREDITED]: credited,
        [DepositStatus.DISPUTED]: alert,
        [DepositStatus.COMPLETED_BUT_REVERSIBLE]: noOp,
        [DepositStatus.TRADE_REVERSED]: alert,
        [DepositStatus.TIMED_OUT_BUT_REVERSIBLE]: alert,
    }) satisfies DepositStatusHandlers;

export const bindStatusStrategy = ({ bind }: ContainerModuleLoadOptions): void => {
    bind(CREDITED_STATUS_HANDLER)
        .toResolvedValue(
            (progress: SaleProgress, bus: EventBus) => new CreditedStatusHandler(progress, bus),
            [SALE_PROGRESS, ASYNC_EVENT_BUS],
        )
        .inSingletonScope();
    bind(ALERT_OUTCOME_STATUS_HANDLER)
        .toResolvedValue(
            (progress: SaleProgress, logger: Logger) => new AlertOutcomeStatusHandler(progress, logger),
            [SALE_PROGRESS, LOGGER],
        )
        .inSingletonScope();
    bind(NO_OP_STATUS_HANDLER)
        .toResolvedValue(() => new NoOpStatusHandler())
        .inSingletonScope();
    bind(UNKNOWN_STATUS_HANDLER)
        .toResolvedValue(
            (progress: SaleProgress, logger: Logger) => new UnknownStatusHandler(progress, logger),
            [SALE_PROGRESS, LOGGER],
        )
        .inSingletonScope();
    bind(DEPOSIT_STATUS_STRATEGY)
        .toResolvedValue(
            (credited: StatusHandler, alert: StatusHandler, noOp: StatusHandler, unknown: StatusHandler) =>
                new DepositStatusStrategyContext(handlersByStatus(credited, alert, noOp), unknown),
            [CREDITED_STATUS_HANDLER, ALERT_OUTCOME_STATUS_HANDLER, NO_OP_STATUS_HANDLER, UNKNOWN_STATUS_HANDLER],
        )
        .inSingletonScope();
    bind(TRACK_DEPOSIT_UPDATE_HANDLER)
        .toResolvedValue(
            (
                account: OwnAccount,
                strategy: StrategyContext<DepositStatusChange>,
                reconciler: DepositReconciler,
                logger: Logger,
            ) => new TrackDepositUpdateCommandHandler(account, strategy, reconciler, logger),
            [OWN_ACCOUNT, DEPOSIT_STATUS_STRATEGY, DEPOSIT_RECONCILER, LOGGER],
        )
        .inSingletonScope();
    bind(ALERT_DEPOSIT_FAILURE_HANDLER)
        .toResolvedValue(
            (account: OwnAccount, logger: Logger) => new AlertDepositFailureCommandHandler(account, logger),
            [OWN_ACCOUNT, LOGGER],
        )
        .inSingletonScope();
    bind(COMMAND_HANDLER).toService(TRACK_DEPOSIT_UPDATE_HANDLER);
    bind(COMMAND_HANDLER).toService(ALERT_DEPOSIT_FAILURE_HANDLER);
};
