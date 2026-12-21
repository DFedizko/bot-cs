import { pinoLines } from "./__builders__/pino-lines.builder";

const EVENT = "csgoempire.call_failed";
const SECRET = "real-secret-value";
const CENSOR = "[REDACTED]";

describe("LOG_REDACTION", () => {
    it.each([
        ["an API key", { apiKey: SECRET }],
        ["an Authorization header", { request: { headers: { Authorization: SECRET } } }],
        ["a Steam password", { login: { password: SECRET } }],
        ["a shared secret", { account: { sharedSecret: SECRET } }],
        ["an identity secret", { identitySecret: SECRET }],
        ["a cookie", { response: { headers: { ["set-cookie"]: SECRET } } }],
        ["an access token", { body: { data: { access_token: SECRET } } }],
        ["a trade URL", { sale: { tradeUrl: SECRET } }],
        ["a trade URL deep in a raw marketplace payload", { payload: [{ data: { metadata: { trade_url: SECRET } } }] }],
    ])("Should never write %s", (_name, fields) => {
        const { logger, lines } = pinoLines();

        logger.info(EVENT, fields);

        expect(JSON.stringify(lines()[0])).not.toContain(SECRET);
    });

    it("Should mark what it hid", () => {
        const { logger, lines } = pinoLines();

        logger.info(EVENT, { apiKey: SECRET });

        expect(lines()[0].apiKey).toBe(CENSOR);
    });
});
