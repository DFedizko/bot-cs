import { Container } from "inversify";
import { PackagesModule } from "@/packages/external/di/packages.module";
import { PackagesDevModule } from "@/packages/external/di/packages.dev-module";
import { AuthModule } from "@/packages/external/auth/auth.module";
import { DatabaseModule } from "@/packages/external/database/database.module";
import { HTTP_MODULES } from "./http-modules";

const UNUSED_API_KEY = "";
const UNUSED_PORT = 0;
const UNUSED_DATABASE = ":memory:";
const UNUSED_SETTING = "only-for-the-api-document-never-served";
const DOCUMENTED_ENV: AppEnv = {
    NODE_ENV: "development",
    CSGOEMPIRE_API_KEY: UNUSED_API_KEY,
    HTTP_PORT: UNUSED_PORT,
    DATABASE_PATH: UNUSED_DATABASE,
    PUBLIC_URL: "https://bot.example.com",
    AUTH_SECRET: UNUSED_SETTING,
    GOOGLE_OAUTH_CLIENT_ID: UNUSED_SETTING,
    GOOGLE_OAUTH_CLIENT_SECRET: UNUSED_SETTING,
    ALLOWED_EMAIL: "owner@example.com",
};

export class ApiDocumentContainer extends Container {
    constructor() {
        super();
        this.load(
            new PackagesModule(DOCUMENTED_ENV),
            new DatabaseModule(),
            new AuthModule(),
            ...HTTP_MODULES(),
            new PackagesDevModule(),
        );
    }
}
