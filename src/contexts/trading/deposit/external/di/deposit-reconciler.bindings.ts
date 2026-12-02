import type { ContainerModuleLoadOptions } from "inversify";
import {
    ASYNC_EVENT_LISTENER,
    COMMAND_BUS,
    COMMAND_DISPATCHER,
    LOGGER,
} from "@/packages/external/di/packages.identifiers";
import type { CommandBus } from "@/packages/application/command-bus";
import type { Logger } from "@/packages/application/logger";
import type { CommandDispatcher } from "@/packages/infrastructure/command-bus/command-dispatcher";
import type { CsgDepositWsClient } from "../../infrastructure/ws/csgoempire/csg-deposit.ws-client";
import { DepositsWsController } from "../../infrastructure/controllers/deposits.ws-controller";
import type { ActiveDepositsGateway } from "../../application/active-deposits.gateway";
import type { OwnAccount } from "../../application/own-account";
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
    bind(DEPOSIT_RECONCILER)
        .toResolvedValue(
            (
                account: OwnAccount,
                deposits: ActiveDepositsGateway,
                progress: SaleProgress,
                bus: CommandBus,
                timer: Timer,
                logger: Logger,
            ) => new DepositReconciler(account, deposits, new DepositStepPlanner(progress), bus, timer, logger),
            [OWN_ACCOUNT, ACTIVE_DEPOSITS_GATEWAY, SALE_PROGRESS, COMMAND_BUS, DEPOSIT_TIMER, LOGGER],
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
            (ws: CsgDepositWsClient, reconciler: DepositReconciler, dispatcher: CommandDispatcher, logger: Logger) =>
                new DepositsWsController(ws, reconciler, dispatcher, logger),
            [CSG_DEPOSIT_WS_CLIENT, DEPOSIT_RECONCILER, COMMAND_DISPATCHER, LOGGER],
        )
        .inSingletonScope();
};
