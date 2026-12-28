import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { lt } from "drizzle-orm";
import type { Logger } from "@/packages/application/logger";
import { AUTH_LOG_EVENTS } from "@/packages/infrastructure/auth/auth.log-events";
import { TOO_MANY_SIGN_INS } from "@/packages/infrastructure/auth/auth.route-docs";
import type { Authenticator, Session } from "@/packages/infrastructure/auth/authenticator";
import type { SignInFlow, SignInStart } from "@/packages/infrastructure/auth/sign-in-flow";
import type { Cookie, HttpRequest, HttpResponse } from "@/packages/infrastructure/http/http-server";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import type { DrizzleDatabase } from "../database/drizzle-database";
import { authAccounts, authSessions, authUsers, authVerifications } from "./auth.schema";

export type AuthSettings = {
    publicUrl: string;
    secret: string;
    googleClientId: string;
    googleClientSecret: string;
    allowedEmail: string;
};

type Identity = { email?: string | null; emailVerified?: boolean };

const PUBLIC_API_PATH = "/bot-api/auth";
const START_PATH = "/sign-in/social";
const CALLBACK_PATH = "/callback/google";
const SIGN_OUT_PATH = "/sign-out";
const SIGN_IN_PAGE = "/sign-in";
const PROVIDER = "google";
const COOKIE_PREFIX = "bot-cs";
const THIRTY_DAYS_IN_SECONDS = 2_592_000;
const NOT_ALLOWED = "account_not_allowed";
const UNAVAILABLE = "unavailable";
const UNKNOWN_REASON = "unknown";
const REASON = /^[a-z_]{1,64}$/;
const BODY_HEADERS = ["content-length", "content-type", "transfer-encoding"];
const UNEXPECTED_FAILURE = { code: "INTERNAL_SERVER_ERROR", message: "Internal server error" };
const NO_TOKENS = { accessToken: null, refreshToken: null, idToken: null };

export class AuthenticatorBetterAuthAdapter implements Authenticator, SignInFlow {
    private readonly origin: string;
    private readonly auth: ReturnType<AuthenticatorBetterAuthAdapter["createAuth"]>;

    constructor(
        private readonly settings: AuthSettings,
        private readonly database: DrizzleDatabase,
        private readonly logger: Logger,
    ) {
        this.origin = new URL(settings.publicUrl).origin;
        this.auth = this.createAuth();
    }

    async authenticate({ headers }: HttpRequest): Promise<Session | null> {
        const found = await this.auth.api.getSession({ headers: new Headers(headers) });
        if (!found || !this.isAllowed(found.user)) return null;
        return { expiresAt: found.session.expiresAt.getTime() };
    }

    async start(request: HttpRequest, { returnTo }: SignInStart): Promise<HttpResponse> {
        const errorPage = new URL(SIGN_IN_PAGE, this.origin);
        errorPage.searchParams.set("returnTo", returnTo);
        const response = await this.post(request, START_PATH, {
            provider: PROVIDER,
            callbackURL: new URL(returnTo, this.origin).href,
            errorCallbackURL: errorPage.href,
        });
        return { ...this.toHttpResponse(response), body: await this.readStart(response) };
    }

    async finish(request: HttpRequest): Promise<HttpResponse> {
        const url = this.toPublicUrl(CALLBACK_PATH);
        this.copySearchParams(request, url);
        const response = await this.handle(new Request(url.href, { headers: this.withoutBody(request) }));
        const location = response.headers.get("location") ?? this.unavailablePage();
        this.logOutcome(new URL(location, this.origin));
        return { ...this.toHttpResponse(response), status: HttpStatus.FOUND, headers: { location } };
    }

    async signOut(request: HttpRequest): Promise<HttpResponse> {
        const response = await this.post(request, SIGN_OUT_PATH, {});
        if (response.ok) this.logger.info(AUTH_LOG_EVENTS.SIGNED_OUT);
        return this.toHttpResponse(response);
    }

    private createAuth() {
        return betterAuth({
            appName: COOKIE_PREFIX,
            baseURL: this.toPublicUrl("").href,
            secret: this.settings.secret,
            database: drizzleAdapter(this.database, {
                provider: "sqlite",
                schema: {
                    user: authUsers,
                    session: authSessions,
                    account: authAccounts,
                    verification: authVerifications,
                },
            }),
            socialProviders: {
                google: {
                    clientId: this.settings.googleClientId,
                    clientSecret: this.settings.googleClientSecret,
                    prompt: "select_account",
                    includeGrantedScopes: false,
                    disableIdTokenSignIn: true,
                    overrideUserInfoOnSignIn: true,
                },
            },
            user: { validateUserInfo: ({ user }) => this.refuseStranger(user) },
            session: { expiresIn: THIRTY_DAYS_IN_SECONDS, disableSessionRefresh: true },
            account: { storeStateStrategy: "cookie", updateAccountOnSignIn: false },
            databaseHooks: {
                account: { create: { before: async (account) => ({ data: { ...account, ...NO_TOKENS } }) } },
                session: { create: { before: async () => this.deleteExpiredSessions() } },
            },
            advanced: { cookiePrefix: this.nameCookies() },
            onAPIError: {
                errorURL: new URL(SIGN_IN_PAGE, this.origin).href,
                throw: true,
            },
            rateLimit: { enabled: true },
            telemetry: { enabled: false },
            logger: { disabled: true },
        });
    }

    private toPublicUrl(path: string): URL {
        return new URL(`${PUBLIC_API_PATH}${path}`, this.origin);
    }

    private refuseStranger(user: Identity): { error: string } | undefined {
        return this.isAllowed(user) ? undefined : { error: NOT_ALLOWED };
    }

    private isAllowed({ email, emailVerified }: Identity): boolean {
        return emailVerified === true && email?.toLowerCase() === this.settings.allowedEmail.toLowerCase();
    }

    private deleteExpiredSessions(): void {
        this.database.delete(authSessions).where(lt(authSessions.expiresAt, new Date())).run();
    }

    private nameCookies(): string {
        return [COOKIE_PREFIX, new URL(this.origin).port].filter(Boolean).join("-");
    }

    private async readStart(response: Response): Promise<object> {
        if (response.status === HttpStatus.TOO_MANY_REQUESTS) return TOO_MANY_SIGN_INS.value;
        const body = (await response.json()) as { url?: string };
        return response.ok ? { url: body.url } : body;
    }

    private post(request: HttpRequest, path: string, body: object): Promise<Response> {
        const headers = this.withoutBody(request);
        headers.set("content-type", "application/json");
        return this.handle(
            new Request(this.toPublicUrl(path).href, { method: "POST", headers, body: JSON.stringify(body) }),
        );
    }

    private async handle(request: Request): Promise<Response> {
        try {
            return await this.auth.handler(request);
        } catch (error: unknown) {
            const name = error instanceof Error ? error.name : UNKNOWN_REASON;
            this.logger.error(AUTH_LOG_EVENTS.UNEXPECTED_ERROR, { error: name });
            return Response.json(UNEXPECTED_FAILURE, { status: HttpStatus.INTERNAL_SERVER_ERROR });
        }
    }

    private withoutBody(request: HttpRequest): Headers {
        const headers = new Headers(request.headers);
        BODY_HEADERS.forEach((name) => headers.delete(name));
        return headers;
    }

    private toHttpResponse(response: Response): HttpResponse {
        return { status: response.status, cookies: this.readCookies(response) };
    }

    private readCookies(response: Response): Record<string, Cookie> {
        return Object.fromEntries(response.headers.getSetCookie().map((line) => this.readCookie(line)));
    }

    private readCookie(line: string): [string, Cookie] {
        const { name, value, maxAge, path, httpOnly, secure, sameSite } = Bun.Cookie.parse(line);
        return [name, { value: decodeURIComponent(value), maxAge, path, httpOnly, secure, sameSite }];
    }

    private copySearchParams({ searchParams }: HttpRequest, url: URL): void {
        Object.entries(searchParams).forEach(([name, values]) =>
            [values].flat().forEach((value) => url.searchParams.append(name, value)),
        );
    }

    private unavailablePage(): string {
        return new URL(`${SIGN_IN_PAGE}?error=${UNAVAILABLE}`, this.origin).href;
    }

    private logOutcome({ pathname, searchParams }: URL): void {
        const error = pathname === SIGN_IN_PAGE ? searchParams.get("error") : null;
        if (error === null) return this.logger.info(AUTH_LOG_EVENTS.SIGNED_IN);
        if (error === NOT_ALLOWED) return this.logger.warn(AUTH_LOG_EVENTS.SIGN_IN_REFUSED);
        this.logger.warn(AUTH_LOG_EVENTS.SIGN_IN_FAILED, { reason: REASON.test(error) ? error : UNKNOWN_REASON });
    }
}
