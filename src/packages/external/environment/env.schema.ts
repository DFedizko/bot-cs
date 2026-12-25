import z from "zod";
import {
    DEFAULT_LOG_DIRECTORY,
    DEFAULT_LOG_LEVEL,
    DEFAULT_LOG_RETENTION_DAYS,
    LOG_LEVELS,
} from "../logging/log-defaults";

const MIN_PORT = 1;
const MAX_PORT = 65535;
const MIN_SECRET_LENGTH = 32;
const MIN_SYNC_INTERVAL_SECONDS = 60;
const DEFAULT_DATABASE_PATH = "data/bot.sqlite";
const HTTP_PROTOCOL = /^https?$/;
const NOT_CONFIGURED = "";

const hasNoPath = (url: string): boolean => {
    const parsed = URL.parse(url);
    return !parsed || parsed.href === `${parsed.origin}/`;
};

const optionalUrl = z
    .union([z.literal(NOT_CONFIGURED).transform(() => undefined), z.url({ protocol: HTTP_PROTOCOL })])
    .optional();

export const envSchema = z.object({
    NODE_ENV: z.enum(["test", "development", "production"]),
    CSGOEMPIRE_API_KEY: z.string().min(1),
    HTTP_PORT: z.coerce.number().int().min(MIN_PORT).max(MAX_PORT),
    PUBLIC_URL: z.url({ protocol: HTTP_PROTOCOL }).refine(hasNoPath),
    AUTH_SECRET: z.string().min(MIN_SECRET_LENGTH),
    GOOGLE_OAUTH_CLIENT_ID: z.string().min(1),
    GOOGLE_OAUTH_CLIENT_SECRET: z.string().min(1),
    ALLOWED_EMAIL: z.email(),
    STEAM_ACCOUNTS: z.string().min(1).optional(),
    ACCOUNT_SYNC_INTERVAL_SECONDS: z.coerce.number().int().min(MIN_SYNC_INTERVAL_SECONDS).optional(),
    DATABASE_PATH: z.string().min(1).default(DEFAULT_DATABASE_PATH),
    LOG_LEVEL: z.enum(LOG_LEVELS).default(DEFAULT_LOG_LEVEL),
    LOG_DIRECTORY: z.string().min(1).default(DEFAULT_LOG_DIRECTORY),
    LOG_RETENTION_DAYS: z.coerce.number().int().positive().default(DEFAULT_LOG_RETENTION_DAYS),
    SERVER_URL: optionalUrl,
    OBSERVABILITY_URL: optionalUrl,
}) satisfies z.ZodType<AppEnv>;
