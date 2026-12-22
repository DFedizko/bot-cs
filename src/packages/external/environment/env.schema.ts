import z from "zod";
import {
    DEFAULT_LOG_DIRECTORY,
    DEFAULT_LOG_LEVEL,
    DEFAULT_LOG_RETENTION_DAYS,
    LOG_FORMATS,
    LOG_LEVELS,
} from "../logging/log-defaults";

const MIN_PORT = 1;
const MAX_PORT = 65535;
const MIN_CHECK_INTERVAL_SECONDS = 15;
const MIN_SYNC_INTERVAL_SECONDS = 60;
const DEFAULT_DATABASE_PATH = "data/bot.sqlite";
const HTTP_PROTOCOL = /^https?$/;
const NOT_CONFIGURED = "";

const optionalUrl = z
    .union([z.literal(NOT_CONFIGURED).transform(() => undefined), z.url({ protocol: HTTP_PROTOCOL })])
    .optional();

const optionalLogFormat = z
    .union([z.literal(NOT_CONFIGURED).transform(() => undefined), z.enum(LOG_FORMATS)])
    .optional();

export const envSchema = z.object({
    NODE_ENV: z.enum(["test", "development", "production"]),
    CSGOEMPIRE_API_KEY: z.string().min(1),
    HTTP_PORT: z.coerce.number().int().min(MIN_PORT).max(MAX_PORT),
    STEAM_ACCOUNTS: z.string().min(1).optional(),
    DELIVERY_CHECK_INTERVAL_SECONDS: z.coerce.number().int().min(MIN_CHECK_INTERVAL_SECONDS).optional(),
    DELIVERY_MAX_WAIT_MINUTES: z.coerce.number().int().positive().optional(),
    ACCOUNT_SYNC_INTERVAL_SECONDS: z.coerce.number().int().min(MIN_SYNC_INTERVAL_SECONDS).optional(),
    DATABASE_PATH: z.string().min(1).default(DEFAULT_DATABASE_PATH),
    LOG_LEVEL: z.enum(LOG_LEVELS).default(DEFAULT_LOG_LEVEL),
    LOG_FORMAT: optionalLogFormat,
    NO_COLOR: z.string().optional(),
    LOG_DIRECTORY: z.string().min(1).default(DEFAULT_LOG_DIRECTORY),
    LOG_RETENTION_DAYS: z.coerce.number().int().positive().default(DEFAULT_LOG_RETENTION_DAYS),
    SERVER_URL: optionalUrl,
    OBSERVABILITY_URL: optionalUrl,
}) satisfies z.ZodType<AppEnv>;
