import { EnvZodAdapter } from "@/packages/external/environment/env.zod-adapter";
import type { Env } from "@/packages/infrastructure/environment/env";
import { InternalServerError } from "@/packages/infrastructure/http/errors/internal-server.error";

const API_KEY = "api-key";
const HTTP_PORT = "3000";
const CHECK_INTERVAL_SECONDS = "60";
const MAX_WAIT_MINUTES = "90";
const TOO_SHORT_INTERVAL = "5";
const DEFAULT_DATABASE_PATH = "data/bot.sqlite";
const DATABASE_PATH = "/var/bot/bot.sqlite";
const DEFAULT_LOG_LEVEL = "info";
const DEBUG_LEVEL = "debug";
const UNKNOWN_LEVEL = "verbose";
const DEFAULT_RETENTION_DAYS = 14;
const RETENTION_DAYS = "30";
const DEFAULT_LOG_DIRECTORY = "logs";
const SERVER_URL = "https://bot.example.com";
const OBSERVABILITY_URL = "https://logs.example.com";
const RUNTIME_ENV = { NODE_ENV: "production", CSGOEMPIRE_API_KEY: API_KEY, HTTP_PORT };

let env: Env;

beforeEach(() => {
    env = new EnvZodAdapter(RUNTIME_ENV);
});

describe("Env", () => {
    it("Should parse enviroment variables", () => {
        const result = env.parse({ NODE_ENV: "development", CSGOEMPIRE_API_KEY: API_KEY, HTTP_PORT });
        expect(result.NODE_ENV).toBe("development");
    });
    it("Should parse the http port as a number", () => {
        const result = env.parse({ NODE_ENV: "development", CSGOEMPIRE_API_KEY: API_KEY, HTTP_PORT });

        expect(result.HTTP_PORT).toBe(Number(HTTP_PORT));
    });
    it("Should throw an error when the http port is not a port number", () => {
        const parse = () => env.parse({ NODE_ENV: "development", CSGOEMPIRE_API_KEY: API_KEY, HTTP_PORT: "http" });

        expect(parse).toThrow(new InternalServerError('Missing value(s) to enviroment key(s): "HTTP_PORT"'));
    });
    it("Should throw an error when the http port is missing", () => {
        const parse = () => env.parse({ NODE_ENV: "development", CSGOEMPIRE_API_KEY: API_KEY });

        expect(parse).toThrow(new InternalServerError('Missing value(s) to enviroment key(s): "HTTP_PORT"'));
    });
    it("Should throw an error when the enviroment has a missing key", () => {
        expect(() => env.parse({ NODE_ENV: "", CSGOEMPIRE_API_KEY: API_KEY, HTTP_PORT })).toThrow(
            new InternalServerError('Missing value(s) to enviroment key(s): "NODE_ENV"'),
        );
        expect(() => env.parse({ NODE_ENV: "", CSGOEMPIRE_API_KEY: "", HTTP_PORT })).toThrow(
            new InternalServerError('Missing value(s) to enviroment key(s): "NODE_ENV"; "CSGOEMPIRE_API_KEY"'),
        );
    });
    it("Should keep the optional steam accounts", () => {
        const result = env.parse({ ...RUNTIME_ENV, STEAM_ACCOUNTS: "[]" });

        expect(result.STEAM_ACCOUNTS).toBe("[]");
    });
    it("Should parse the delivery tracking settings as numbers", () => {
        const result = env.parse({
            ...RUNTIME_ENV,
            DELIVERY_CHECK_INTERVAL_SECONDS: CHECK_INTERVAL_SECONDS,
            DELIVERY_MAX_WAIT_MINUTES: MAX_WAIT_MINUTES,
        });

        expect([result.DELIVERY_CHECK_INTERVAL_SECONDS, result.DELIVERY_MAX_WAIT_MINUTES]).toEqual([
            Number(CHECK_INTERVAL_SECONDS),
            Number(MAX_WAIT_MINUTES),
        ]);
    });
    it("Should refuse a check interval that would hammer steam", () => {
        const parse = () => env.parse({ ...RUNTIME_ENV, DELIVERY_CHECK_INTERVAL_SECONDS: TOO_SHORT_INTERVAL });

        expect(parse).toThrow(
            new InternalServerError('Missing value(s) to enviroment key(s): "DELIVERY_CHECK_INTERVAL_SECONDS"'),
        );
    });
    it("Should parse the account sync interval as a number", () => {
        const result = env.parse({ ...RUNTIME_ENV, ACCOUNT_SYNC_INTERVAL_SECONDS: CHECK_INTERVAL_SECONDS });

        expect(result.ACCOUNT_SYNC_INTERVAL_SECONDS).toBe(Number(CHECK_INTERVAL_SECONDS));
    });
    it("Should refuse an account sync interval that would hammer csgoempire", () => {
        const parse = () => env.parse({ ...RUNTIME_ENV, ACCOUNT_SYNC_INTERVAL_SECONDS: TOO_SHORT_INTERVAL });

        expect(parse).toThrow(
            new InternalServerError('Missing value(s) to enviroment key(s): "ACCOUNT_SYNC_INTERVAL_SECONDS"'),
        );
    });
    it("Should refuse a max wait that is not a positive number of minutes", () => {
        const parse = () => env.parse({ ...RUNTIME_ENV, DELIVERY_MAX_WAIT_MINUTES: "0" });

        expect(parse).toThrow(
            new InternalServerError('Missing value(s) to enviroment key(s): "DELIVERY_MAX_WAIT_MINUTES"'),
        );
    });
    it("Should keep the database path it is given", () => {
        const result = env.parse({ ...RUNTIME_ENV, DATABASE_PATH });

        expect(result.DATABASE_PATH).toBe(DATABASE_PATH);
    });
    it("Should load the enviroment variables from the runtime", () => {
        const result = env.load();

        expect(result).toEqual({
            NODE_ENV: "production",
            CSGOEMPIRE_API_KEY: API_KEY,
            HTTP_PORT: Number(HTTP_PORT),
            DATABASE_PATH: DEFAULT_DATABASE_PATH,
            LOG_LEVEL: DEFAULT_LOG_LEVEL,
            LOG_DIRECTORY: DEFAULT_LOG_DIRECTORY,
            LOG_RETENTION_DAYS: DEFAULT_RETENTION_DAYS,
        });
    });

    describe("Terminal output", () => {
        it.each(["pretty", "json"])("Should keep the forced log format %s", (LOG_FORMAT) => {
            const result = env.parse({ ...RUNTIME_ENV, LOG_FORMAT });

            expect(result.LOG_FORMAT).toBe(LOG_FORMAT as AppEnv["LOG_FORMAT"]);
        });

        it("Should leave the log format to the terminal when it is empty", () => {
            const result = env.parse({ ...RUNTIME_ENV, LOG_FORMAT: "" });

            expect(result.LOG_FORMAT).toBeUndefined();
        });

        it("Should refuse an unknown log format", () => {
            const parse = () => env.parse({ ...RUNTIME_ENV, LOG_FORMAT: "xml" });

            expect(parse).toThrow(new InternalServerError('Missing value(s) to enviroment key(s): "LOG_FORMAT"'));
        });

        it("Should keep the wish for no color", () => {
            const result = env.parse({ ...RUNTIME_ENV, NO_COLOR: "1" });

            expect(result.NO_COLOR).toBe("1");
        });
    });

    describe("Startup urls", () => {
        it("Should keep the configured urls", () => {
            const result = env.parse({ ...RUNTIME_ENV, SERVER_URL, OBSERVABILITY_URL });

            expect([result.SERVER_URL, result.OBSERVABILITY_URL]).toEqual([SERVER_URL, OBSERVABILITY_URL]);
        });
        it("Should treat an empty url as not configured", () => {
            const result = env.parse({ ...RUNTIME_ENV, SERVER_URL: "", OBSERVABILITY_URL: "" });

            expect([result.SERVER_URL, result.OBSERVABILITY_URL]).toEqual([undefined, undefined]);
        });
        it.each(["bot.example.com", "localhost:3000", "ftp://bot.example.com"])("Should reject %s", (url) => {
            const parse = () => env.parse({ ...RUNTIME_ENV, SERVER_URL: url, OBSERVABILITY_URL: url });

            expect(parse).toThrow(
                new InternalServerError('Missing value(s) to enviroment key(s): "SERVER_URL"; "OBSERVABILITY_URL"'),
            );
        });
    });

    describe("Logging", () => {
        it("Should log at info level by default", () => {
            const result = env.parse(RUNTIME_ENV);

            expect(result.LOG_LEVEL).toBe(DEFAULT_LOG_LEVEL);
        });
        it("Should parse the log level", () => {
            const result = env.parse({ ...RUNTIME_ENV, LOG_LEVEL: DEBUG_LEVEL });

            expect(result.LOG_LEVEL).toBe(DEBUG_LEVEL);
        });
        it("Should reject an unknown log level", () => {
            const parse = () => env.parse({ ...RUNTIME_ENV, LOG_LEVEL: UNKNOWN_LEVEL });

            expect(parse).toThrow(new InternalServerError('Missing value(s) to enviroment key(s): "LOG_LEVEL"'));
        });
        it("Should keep the log files for 14 days by default", () => {
            const result = env.parse(RUNTIME_ENV);

            expect(result.LOG_RETENTION_DAYS).toBe(DEFAULT_RETENTION_DAYS);
        });
        it("Should parse the log retention days as a number", () => {
            const result = env.parse({ ...RUNTIME_ENV, LOG_RETENTION_DAYS: RETENTION_DAYS });

            expect(result.LOG_RETENTION_DAYS).toBe(Number(RETENTION_DAYS));
        });
        it("Should write the log files to the logs folder by default", () => {
            const result = env.parse(RUNTIME_ENV);

            expect(result.LOG_DIRECTORY).toBe(DEFAULT_LOG_DIRECTORY);
        });
    });
});
