import { AUTH_ENV } from "@/__builders__/auth-env.builder";
import { silentLogs } from "@/__builders__/silent-logs.builder";
import { Container, type ContainerModule } from "inversify";
import { PackagesModule } from "@/packages/external/di/packages.module";
import { TradingSharedModule } from "@/contexts/trading/shared/external/di/trading-shared.module";
import { DepositModule } from "@/contexts/trading/deposit/external/di/deposit.module";
import { DepositDevModule } from "@/contexts/trading/deposit/external/di/deposit.dev-module";
import { DepositProdModule } from "@/contexts/trading/deposit/external/di/deposit.prod-module";

const API_KEY = "api-key";
const ANY_FREE_PORT = 0;
const IN_MEMORY_DATABASE = ":memory:";

export type DepositEnv = Exclude<AppEnv["NODE_ENV"], "test">;

const DEPOSIT_ENV_MODULES: Record<DepositEnv, () => ContainerModule> = {
    development: () => new DepositDevModule(),
    production: () => new DepositProdModule(),
};

export const depositContainer = (nodeEnv: DepositEnv): Container => {
    const container = new Container();
    container.load(
        new PackagesModule({
            NODE_ENV: nodeEnv,
            CSGOEMPIRE_API_KEY: API_KEY,
            HTTP_PORT: ANY_FREE_PORT,
            DATABASE_PATH: IN_MEMORY_DATABASE,
            ...AUTH_ENV,
        }),
        new TradingSharedModule(),
        new DepositModule(),
        DEPOSIT_ENV_MODULES[nodeEnv](),
    );
    return silentLogs(container);
};
