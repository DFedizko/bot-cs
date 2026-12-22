import type { ContainerModuleLoadOptions } from "inversify";
import type { Clock } from "@/packages/application/clock";
import type { Logger } from "@/packages/application/logger";
import { DATABASE } from "@/packages/external/database/database.identifiers";
import type { DrizzleDatabase } from "@/packages/external/database/drizzle-database";
import { CLOCK, LOGGER } from "@/packages/external/di/packages.identifiers";
import type { AwaitedCreditsDao } from "../../application/alert-late-credits/awaited-credits.dao";
import { LateCreditsWatcher } from "../../application/alert-late-credits/late-credits.watcher";
import { TradeRecordAwaitedCreditsDaoDrizzle } from "../daos/trade-record-awaited-credits.dao.drizzle";
import { AWAITED_CREDITS_DAO, LATE_CREDITS_WATCHER } from "./trade-records.identifiers";

export const bindLateCredits = ({ bind }: ContainerModuleLoadOptions): void => {
    bind(AWAITED_CREDITS_DAO)
        .toResolvedValue((database: DrizzleDatabase) => new TradeRecordAwaitedCreditsDaoDrizzle(database), [DATABASE])
        .inSingletonScope();
    bind(LATE_CREDITS_WATCHER)
        .toResolvedValue(
            (credits: AwaitedCreditsDao, clock: Clock, logger: Logger) =>
                new LateCreditsWatcher(credits, clock, logger),
            [AWAITED_CREDITS_DAO, CLOCK, LOGGER],
        )
        .inSingletonScope();
};
