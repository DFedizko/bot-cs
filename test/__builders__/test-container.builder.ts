import { AUTH_ENV } from "@/__builders__/auth-env.builder";
import type { Container } from "inversify";
import { RootContainer } from "@/composition-root/root-container";
import { DATABASE_MIGRATOR } from "@/packages/external/database/database.identifiers";
import { fakeExternals } from "./externals.builder";

const API_KEY = "api-key";
const ANY_FREE_PORT = 0;
const IN_MEMORY_DATABASE = ":memory:";
const REAL_GATEWAYS_ENV = "production";
const STEAM_ACCOUNTS = JSON.stringify([
    {
        accountId: 303119,
        username: "buyer",
        password: "test-password",
        sharedSecret: "c2hhcmVkLXNlY3JldA==",
        identitySecret: "aWRlbnRpdHktc2VjcmV0",
    },
    {
        accountId: 404220,
        username: "second-buyer",
        password: "second-password",
        sharedSecret: "c2Vjb25kLXNoYXJlZA==",
        identitySecret: "c2Vjb25kLWlkZW50aXR5",
    },
]);

const migrated = (container: Container): Container => {
    container.get(DATABASE_MIGRATOR).migrate();
    return container;
};

export const testContainer = (
    nodeEnv: AppEnv["NODE_ENV"] = REAL_GATEWAYS_ENV,
    bindExternals: (container: Container) => Container = fakeExternals,
    settings: Partial<AppEnv> = {},
): Container =>
    migrated(
        bindExternals(
            new RootContainer({
                NODE_ENV: nodeEnv,
                CSGOEMPIRE_API_KEY: API_KEY,
                HTTP_PORT: ANY_FREE_PORT,
                DATABASE_PATH: IN_MEMORY_DATABASE,
                ...AUTH_ENV,
                STEAM_ACCOUNTS,
                ...settings,
            }),
        ),
    );
