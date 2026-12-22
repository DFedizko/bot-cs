import type { LogContext } from "@/packages/application/log-context";
import type { ContainerModuleLoadOptions } from "inversify";
import {
    ASYNC_EVENT_LISTENER,
    COMMAND_DISPATCHER,
    LOG_CONTEXT,
    LOGGER,
} from "@/packages/external/di/packages.identifiers";
import { CommandBusInMemory } from "@/packages/infrastructure/command-bus/command-bus.in-memory";
import type { StrategyContext } from "@/packages/application/strategy/strategy-context";
import type { DepositStatusChange } from "../../application/track-deposit-update/deposit-status-change";
import type { PublishItemSoldCommandHandler } from "../../application/publish-item-sold/publish-item-sold.command-handler";
import type { MarkSaleSentCommandHandler } from "../../application/mark-sale-sent/mark-sale-sent.command-handler";
import type { CommandBus } from "@/packages/application/command-bus";
import type { Logger } from "@/packages/application/logger";
import type { CommandDispatcher } from "@/packages/infrastructure/command-bus/command-dispatcher";
import type { CsgDepositWsClient } from "../../infrastructure/ws/csgoempire/csg-deposit.ws-client";
import { DepositsWsController } from "../../infrastructure/controllers/deposits.ws-controller";
import type { ActiveDepositsGateway } from "../../application/active-deposits.gateway";
import type { OwnAccount } from "../../application/own-account";
import type { DepositStatusJournal } from "../../application/deposit-status.journal";
import type { SaleProgress } from "../../application/sale-progress";
import type { Timer } from "../../application/reconcile-deposits/timer";
import { DepositStepPlanner } from "../../application/reconcile-deposits/deposit-step.planner";
import { DepositReconciler } from "../../application/reconcile-deposits/deposit.reconciler";
import { OnItemsDepositedReconcile } from "../../application/reconcile-deposits/on-items-deposited-reconcile";
import { DepositsStartupController } from "../../infrastructure/controllers/deposits.startup-controller";
import { TimerTimeoutAdapter } from "../scheduling/timer.timeout-adapter";
import {
    ACTIVE_DEPOSITS_GATEWAY,
    CSG_DEPOSIT_WS_CLIENT,
    DEPOSITS_WS_CONTROLLER,
    DEPOSIT_RECONCILER,
    DEPOSIT_STATUS_JOURNAL,
    DEPOSIT_STATUS_STRATEGY,
    DEPOSIT_STEP_BUS,
    MARK_SALE_SENT_HANDLER,
    PUBLISH_ITEM_SOLD_HANDLER,
    DEPOSIT_TIMER,
    DEPOSITS_STARTUP_CONTROLLER,
    ON_ITEMS_DEPOSITED,
    OWN_ACCOUNT,
    SALE_PROGRESS,
} from "./deposit.identifiers";

export const bindReconciler = ({ bind }: ContainerModuleLoadOptions): void => {
    bind(DEPOSIT_TIMER)
        .toResolvedValue(() => new TimerTimeoutAdapter())
        .inSingletonScope();
    bind(DEPOSIT_STEP_BUS)
        .toResolvedValue(
            (publishItemSold: PublishItemSoldCommandHandler, markSaleSent: MarkSaleSentCommandHandler) => {
                const stepBus = new CommandBusInMemory();
                stepBus.register(publishItemSold);
                stepBus.register(markSaleSent);
                return stepBus;
            },
            [PUBLISH_ITEM_SOLD_HANDLER, MARK_SALE_SENT_HANDLER],
        )
        .inSingletonScope();
    bind(DEPOSIT_RECONCILER)
        .toResolvedValue(
            (
                account: OwnAccount,
                deposits: ActiveDepositsGateway,
                progress: SaleProgress,
                stepBus: CommandBus,
                strategy: StrategyContext<DepositStatusChange>,
                journal: DepositStatusJournal,
                timer: Timer,
                logger: Logger,
                context: LogContext,
            ) => {
                const planner = new DepositStepPlanner(progress);
                return new DepositReconciler(
                    account,
                    deposits,
                    planner,
                    stepBus,
                    strategy,
                    journal,
                    timer,
                    logger,
                    context,
                );
            },
            [
                OWN_ACCOUNT,
                ACTIVE_DEPOSITS_GATEWAY,
                SALE_PROGRESS,
                DEPOSIT_STEP_BUS,
                DEPOSIT_STATUS_STRATEGY,
                DEPOSIT_STATUS_JOURNAL,
                DEPOSIT_TIMER,
                LOGGER,
                LOG_CONTEXT,
            ],
        )
        .inSingletonScope();
    bind(ON_ITEMS_DEPOSITED)
        .toResolvedValue(
            (reconciler: DepositReconciler) => new OnItemsDepositedReconcile(reconciler),
            [DEPOSIT_RECONCILER],
        )
        .inSingletonScope();
    bind(ASYNC_EVENT_LISTENER).toService(ON_ITEMS_DEPOSITED);
    bind(DEPOSITS_STARTUP_CONTROLLER)
        .toResolvedValue(
            (reconciler: DepositReconciler, logger: Logger) => new DepositsStartupController(reconciler, logger),
            [DEPOSIT_RECONCILER, LOGGER],
        )
        .inSingletonScope();
    bind(DEPOSITS_WS_CONTROLLER)
        .toResolvedValue(
            (ws: CsgDepositWsClient, dispatcher: CommandDispatcher) => new DepositsWsController(ws, dispatcher),
            [CSG_DEPOSIT_WS_CLIENT, COMMAND_DISPATCHER],
        )
        .inSingletonScope();
};
