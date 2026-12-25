import { AUTH_ENV } from "@/__builders__/auth-env.builder";
import { silentLogs } from "@/__builders__/silent-logs.builder";
import { Container } from "inversify";
import { PackagesModule } from "@/packages/external/di/packages.module";
import { CatalogModule } from "@/contexts/catalog/external/di/catalog.module";
import { CatalogHttpModule } from "@/contexts/catalog/external/di/catalog-http.module";

const API_KEY = "api-key";
const ANY_FREE_PORT = 0;
const IN_MEMORY_DATABASE = ":memory:";

export type CatalogEnv = Exclude<AppEnv["NODE_ENV"], "test">;

export const catalogContainer = (nodeEnv: CatalogEnv = "production"): Container => {
    const container = new Container();
    container.load(
        new PackagesModule({
            NODE_ENV: nodeEnv,
            CSGOEMPIRE_API_KEY: API_KEY,
            HTTP_PORT: ANY_FREE_PORT,
            DATABASE_PATH: IN_MEMORY_DATABASE,
            ...AUTH_ENV,
        }),
        new CatalogModule(),
        new CatalogHttpModule(),
    );
    return silentLogs(container);
};
