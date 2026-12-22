declare global {
    interface AppEnv {
        NODE_ENV: "test" | "development" | "production";
        CSGOEMPIRE_API_KEY: string;
        HTTP_PORT: number;
        STEAM_ACCOUNTS?: string;
        DELIVERY_CHECK_INTERVAL_SECONDS?: number;
        DELIVERY_MAX_WAIT_MINUTES?: number;
        ACCOUNT_SYNC_INTERVAL_SECONDS?: number;
        DATABASE_PATH: string;
        LOG_LEVEL?: "debug" | "info" | "warn" | "error";
        LOG_FORMAT?: "pretty" | "json";
        NO_COLOR?: string;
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
