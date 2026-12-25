import type { Authenticator, Session } from "@/packages/infrastructure/auth/authenticator";
import type { SignInFlow } from "@/packages/infrastructure/auth/sign-in-flow";
import type { HttpResponse } from "@/packages/infrastructure/http/http-server";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";

export const FAKE_SESSION: Session = { expiresAt: 1_742_592_000_000 };
export const GOOGLE_SIGN_IN_URL = "https://accounts.google.com/o/oauth2/v2/auth?state=fake";
export const APP_HOME = "https://bot.example.com/";

export class AuthenticatorFakeAdapter implements Authenticator, SignInFlow {
    constructor(private session: Session | null = FAKE_SESSION) {}

    async authenticate(): Promise<Session | null> {
        return this.session;
    }

    async start(): Promise<HttpResponse> {
        return { body: { url: GOOGLE_SIGN_IN_URL } };
    }

    async finish(): Promise<HttpResponse> {
        return { status: HttpStatus.FOUND, headers: { location: APP_HOME } };
    }

    async signOut(): Promise<HttpResponse> {
        this.session = null;
        return { status: HttpStatus.OK };
    }
}
