import { pinoLines } from "./__builders__/pino-lines.builder";

const EVENT = "csgoempire.call_failed";
const SECRET = "real-secret-value";
const CENSOR = "[REDACTED]";

describe("LogRedactor", () => {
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

    it("Should never write a secret from the body of a failed call", () => {
        const { logger, lines } = pinoLines();

        logger.error(EVENT, {}, Object.assign(new Error("refused"), { responseBody: { access_token: SECRET } }));

        expect(JSON.stringify(lines()[0])).not.toContain(SECRET);
    });

    it("Should find a secret key whatever its case", () => {
        const { logger, lines } = pinoLines();

        logger.info(EVENT, { headers: { AUTHORIZATION: SECRET } });

        expect(JSON.stringify(lines()[0])).not.toContain(SECRET);
    });

    it("Should leave the fields it logs untouched", () => {
        const { logger } = pinoLines();
        const fields = { login: { password: SECRET } };

        logger.info(EVENT, fields);

        expect(fields.login.password).toBe(SECRET);
    });

    it("Should never write a secret from the cause of a failure", () => {
        const { logger, lines } = pinoLines();
        const cause = Object.assign(new Error("refused"), { request: { headers: { cookie: SECRET } } });

        logger.error(EVENT, {}, new Error("bid failed", { cause }));

        expect(JSON.stringify(lines()[0])).not.toContain(SECRET);
    });
});
