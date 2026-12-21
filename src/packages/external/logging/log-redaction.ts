const CENSOR = "[REDACTED]";
const MAX_NESTING = 6;
const NESTING_PREFIXES = Array.from({ length: MAX_NESTING + 1 }, (_, depth) => "*.".repeat(depth));
const SECRET_KEYS = [
    "apiKey",
    "api_key",
    "api_token",
    "CSGOEMPIRE_API_KEY",
    "STEAM_ACCOUNTS",
    "authorization",
    "Authorization",
    "cookie",
    "Cookie",
    '["set-cookie"]',
    "password",
    "sharedSecret",
    "shared_secret",
    "identitySecret",
    "identity_secret",
    "secret",
    "token",
    "accessToken",
    "access_token",
    "refreshToken",
    "refresh_token",
    "sessionToken",
    "sessionid",
    "sessionId",
    "steamLoginSecure",
    "socket_token",
    "socket_signature",
    "trade_offer_token",
    "tradeUrl",
    "trade_url",
    "tradelink",
];

export const LOG_REDACTION = {
    paths: NESTING_PREFIXES.flatMap((prefix) => SECRET_KEYS.map((key) => `${prefix}${key}`)),
    censor: CENSOR,
};
