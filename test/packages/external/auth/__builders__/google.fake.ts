import { ALLOWED_EMAIL, AUTH_ENV } from "@/__builders__/auth-env.builder";

const TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token";
const LOCAL_ADDRESS = "http://localhost:";
const ONE_HOUR_IN_SECONDS = 3600;
const ONE_SECOND_IN_MS = 1000;
const REAL_FETCH = globalThis.fetch;
const UNREAD_SIGNATURE = "signature";

export const GOOGLE_ACCESS_TOKEN = "google-access-token";
export const GOOGLE_REFRESH_TOKEN = "google-refresh-token";

export type GoogleAccount = { sub: string; email: string; email_verified: boolean; name: string };

export const OWNER: GoogleAccount = { sub: "1001", email: ALLOWED_EMAIL, email_verified: true, name: "Owner" };
export const STRANGER: GoogleAccount = { ...OWNER, sub: "2002", email: "stranger@example.com" };

const encode = (part: object): string => Buffer.from(JSON.stringify(part)).toString("base64url");

const idTokenOf = (account: GoogleAccount): string => {
    const issuedAt = Math.floor(Date.now() / ONE_SECOND_IN_MS);
    const claims = {
        iss: "https://accounts.google.com",
        aud: AUTH_ENV.GOOGLE_OAUTH_CLIENT_ID,
        iat: issuedAt,
        exp: issuedAt + ONE_HOUR_IN_SECONDS,
        ...account,
    };
    return [encode({ alg: "RS256", kid: "test" }), encode(claims), UNREAD_SIGNATURE].join(".");
};

const tokensOf = (account: GoogleAccount): Response =>
    Response.json({
        access_token: GOOGLE_ACCESS_TOKEN,
        refresh_token: GOOGLE_REFRESH_TOKEN,
        id_token: idTokenOf(account),
        expires_in: ONE_HOUR_IN_SECONDS,
        token_type: "Bearer",
    });

export const fakeGoogle = (account: GoogleAccount | null): void => {
    const answer = async (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
        const url = input instanceof Request ? input.url : String(input);
        if (url.startsWith(LOCAL_ADDRESS)) return REAL_FETCH(input, init);
        if (url !== TOKEN_ENDPOINT) throw new Error(`A test tried to reach ${url}`);
        return account ? tokensOf(account) : Response.json({ error: "invalid_grant" }, { status: 400 });
    };
    jest.spyOn(globalThis, "fetch").mockImplementation(answer as typeof fetch);
};
