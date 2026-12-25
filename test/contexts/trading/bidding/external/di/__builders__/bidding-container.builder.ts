import { AUTH_ENV } from "@/__builders__/auth-env.builder";
import { silentLogs } from "@/__builders__/silent-logs.builder";
import { Container, type ContainerModule } from "inversify";
import { PackagesModule } from "@/packages/external/di/packages.module";
import { TradingSharedModule } from "@/contexts/trading/shared/external/di/trading-shared.module";
import { BiddingModule } from "@/contexts/trading/bidding/external/di/bidding.module";
import { BiddingHttpModule } from "@/contexts/trading/bidding/external/di/bidding-http.module";
import { DatabaseModule } from "@/packages/external/database/database.module";
import { CatalogModule } from "@/contexts/catalog/external/di/catalog.module";
import { BiddingDevModule } from "@/contexts/trading/bidding/external/di/bidding.dev-module";
import { BiddingProdModule } from "@/contexts/trading/bidding/external/di/bidding.prod-module";

const API_KEY = "api-key";
const ANY_FREE_PORT = 0;
const IN_MEMORY_DATABASE = ":memory:";

type BiddingEnv = Exclude<AppEnv["NODE_ENV"], "test">;

const BIDDING_ENV_MODULES: Record<BiddingEnv, () => ContainerModule> = {
    development: () => new BiddingDevModule(),
    production: () => new BiddingProdModule(),
};

export const biddingContainer = (nodeEnv: BiddingEnv): Container => {
    const container = new Container();
    container.load(
        new PackagesModule({
            NODE_ENV: nodeEnv,
            CSGOEMPIRE_API_KEY: API_KEY,
            HTTP_PORT: ANY_FREE_PORT,
            DATABASE_PATH: IN_MEMORY_DATABASE,
            ...AUTH_ENV,
        }),
        new DatabaseModule(),
        new TradingSharedModule(),
        new BiddingModule(),
        new BiddingHttpModule(),
        BIDDING_ENV_MODULES[nodeEnv](),
        new CatalogModule(),
    );
    return silentLogs(container);
};
