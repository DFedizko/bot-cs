import type { paths } from "@/shared/api/bot-api";
import type { HttpClient } from "@/shared/lib/http/http-client";
import { HttpError } from "@/shared/lib/http/http-error";
import type { SessionService } from "../ports/session.service";

type SignInBody = paths["/auth/sign-in"]["post"]["responses"][200]["content"]["application/json"];

const SESSION_PATH = "/auth/session";
const SIGN_IN_PATH = "/auth/sign-in";
const SIGN_OUT_PATH = "/auth/sign-out";
const CHECK_LIMIT_MS = 8000;

export class SessionHttpService implements SessionService {
    constructor(
        private readonly http: HttpClient,
        private readonly checkLimitMs = CHECK_LIMIT_MS,
    ) {}

    async isSignedIn(): Promise<boolean> {
        try {
            await Promise.race([this.http.get(SESSION_PATH), this.failAtLimit()]);
            return true;
        } catch (error: unknown) {
            if (error instanceof HttpError && error.status === HttpError.UNAUTHENTICATED) return false;
            throw error;
        }
    }

    private failAtLimit(): Promise<never> {
        const tooSlow = new HttpError({ code: HttpError.NETWORK_ERROR, message: "The bot took too long to answer" });
        return new Promise((_resolve, reject) => setTimeout(() => reject(tooSlow), this.checkLimitMs));
    }

    async startSignIn(returnTo: string): Promise<string> {
        const { url } = await this.http.post<SignInBody>(SIGN_IN_PATH, { body: { returnTo } });
        return url;
    }

    async signOut(): Promise<void> {
        await this.http.post(SIGN_OUT_PATH);
    }
}
