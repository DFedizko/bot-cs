type Plain = Record<string, unknown>;

const URL_TOKEN = /token=[^&"\s]+/g;
const URL_TOKEN_MARK = "token=";
const CENSORED_TOKEN = "token=[REDACTED]";

const SECRET_KEYS = new Set([
    "steam_api_key",
    "steamapikey",
    "user_hash",
    "extra_cred",
    "session",
    "registration_ip",
    "twofactorcode",
    "apikey",
    "api_key",
    "api_token",
    "csgoempire_api_key",
    "steam_accounts",
    "authorization",
    "cookie",
    "set-cookie",
    "password",
    "sharedsecret",
    "shared_secret",
    "identitysecret",
    "identity_secret",
    "secret",
    "token",
    "accesstoken",
    "access_token",
    "refreshtoken",
    "refresh_token",
    "sessiontoken",
    "sessionid",
    "steamloginsecure",
    "socket_token",
    "socket_signature",
    "trade_offer_token",
    "tradeurl",
    "trade_url",
    "steam_trade_url",
    "tradelink",
]);

export class LogRedactor {
    static readonly CENSOR = "[REDACTED]";
    static readonly TRUNCATED = "[TRUNCATED]";
    private static readonly MAX_DEPTH = 10;
    private readonly walkedPrototypes: ReadonlySet<object | null>;

    constructor(serializedPrototypes: readonly object[] = []) {
        this.walkedPrototypes = new Set([Object.prototype, null, ...serializedPrototypes]);
    }

    redact(value: unknown, depth = 0): unknown {
        if (depth > LogRedactor.MAX_DEPTH) return LogRedactor.TRUNCATED;
        if (typeof value === "string") return this.redactUrlToken(value);
        if (Array.isArray(value)) return value.map((item) => this.redact(item, depth + 1));
        if (!this.isPlain(value)) return value;
        return Object.fromEntries(Object.entries(value).map(([key, field]) => this.redactEntry(key, field, depth)));
    }

    private redactUrlToken(text: string): string {
        return text.includes(URL_TOKEN_MARK) ? text.replace(URL_TOKEN, CENSORED_TOKEN) : text;
    }

    private isPlain(value: unknown): value is Plain {
        if (typeof value !== "object" || value === null) return false;
        return this.walkedPrototypes.has(Object.getPrototypeOf(value));
    }

    private redactEntry(key: string, field: unknown, depth: number): [string, unknown] {
        if (SECRET_KEYS.has(key.toLowerCase())) return [key, LogRedactor.CENSOR];
        return [key, this.redact(field, depth + 1)];
    }
}
