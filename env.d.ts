declare global {
    interface AppEnv {
        NODE_ENV: "test" | "development" | "production";
        CSGOEMPIRE_API_KEY: string;
        HTTP_PORT: number;
        PUBLIC_URL: string;
        AUTH_SECRET: string;
        GOOGLE_OAUTH_CLIENT_ID: string;
        GOOGLE_OAUTH_CLIENT_SECRET: string;
        ALLOWED_EMAIL: string;
        STEAM_ACCOUNTS?: string;
        ACCOUNT_SYNC_INTERVAL_SECONDS?: number;
        DATABASE_PATH: string;
        LOG_LEVEL?: "debug" | "info" | "warn" | "error";
        LOG_DIRECTORY?: string;
        LOG_RETENTION_DAYS?: number;
        SERVER_URL?: string;
        OBSERVABILITY_URL?: string;
    }
    namespace NodeJS {
        interface ProcessEnv extends Partial<Record<keyof AppEnv, string>> {}
    }
}

export {};
