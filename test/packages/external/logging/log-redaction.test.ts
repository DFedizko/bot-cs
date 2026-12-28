import { pinoLines } from "./__builders__/pino-lines.builder";

const EVENT = "csgoempire.call_failed";
const SECRET = "real-secret-value";
const CENSOR = "[REDACTED]";
const DEEPER_THAN_WALKED = 12;
const ISSUED_AT = "2026-12-21T12:00:00.000Z";

class FooHeaders {
    constructor(readonly Authorization: string) {}
}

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
        ["a Steam API key", { responseBody: { user: { steam_api_key: SECRET } } }],
        ["a user hash", { responseBody: { user: { user_hash: SECRET } } }],
        ["an extra credential", { responseBody: { user: { extra_cred: { value: SECRET } } } }],
        ["a marketplace session", { responseBody: { user: { session: SECRET } } }],
        ["a registration IP", { responseBody: { user: { registration_ip: SECRET } } }],
        ["a Steam two-factor code", { logOn: { twoFactorCode: SECRET } }],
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

    it("Should never write a secret held by a class instance in the fields", () => {
        const { logger, lines } = pinoLines();

        logger.info(EVENT, { config: { headers: new FooHeaders(SECRET) } });

        expect(JSON.stringify(lines()[0])).not.toContain(SECRET);
    });

    it("Should never write a secret held by a class instance in the cause of a failure", () => {
        const { logger, lines } = pinoLines();
        const cause = Object.assign(new Error("refused"), { config: { headers: new FooHeaders(SECRET) } });

        logger.error(EVENT, {}, new Error("bid failed", { cause }));

        expect(JSON.stringify(lines()[0])).not.toContain(SECRET);
    });

    it("Should keep a date as a date", () => {
        const { logger, lines } = pinoLines();

        logger.info(EVENT, { issuedAt: new Date(ISSUED_AT) });

        expect(lines()[0].issuedAt).toBe(ISSUED_AT);
    });

    it("Should hide the token of a trade URL logged under any name", () => {
        const { logger, lines } = pinoLines();

        logger.info(EVENT, { link: `https://steamcommunity.com/tradeoffer/new/?partner=4000000001&token=${SECRET}` });

        expect(lines()[0].link).toBe("https://steamcommunity.com/tradeoffer/new/?partner=4000000001&token=[REDACTED]");
    });

    it("Should hide the token of a trade URL in the message of an error", () => {
        const { logger, lines } = pinoLines();

        logger.error(
            EVENT,
            {},
            new Error(`bad url https://steamcommunity.com/tradeoffer/new/?partner=4000000001&token=${SECRET}`),
        );

        expect(JSON.stringify(lines()[0])).not.toContain(SECRET);
    });

    it("Should cut what is nested deeper than it walks instead of writing it unchecked", () => {
        const { logger, lines } = pinoLines();
        const deep = Array.from({ length: DEEPER_THAN_WALKED }).reduce<object>((inner) => ({ inner }), {
            password: SECRET,
        });

        logger.info(EVENT, { deep });

        expect(JSON.stringify(lines()[0])).not.toContain(SECRET);
    });

    it("Should never write a secret bound to a child logger", () => {
        const { logger, lines } = pinoLines();

        logger.child({ apiKey: SECRET }).info(EVENT);

        expect(JSON.stringify(lines()[0])).not.toContain(SECRET);
    });
});
