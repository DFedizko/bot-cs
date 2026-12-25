import type { paths } from "@/shared/api/bot-api";
import type { HttpClient } from "@/shared/lib/http/http-client";
import { HttpError } from "@/shared/lib/http/http-error";
import type { SessionService } from "../ports/session.service";

type SignInBody = paths["/auth/sign-in"]["post"]["responses"][200]["content"]["application/json"];

const SESSION_PATH = "/auth/session";
const SIGN_IN_PATH = "/auth/sign-in";
const SIGN_OUT_PATH = "/auth/sign-out";

export class SessionHttpService implements SessionService {
    constructor(private readonly http: HttpClient) {}

    async isSignedIn(): Promise<boolean> {
        try {
            await this.http.get(SESSION_PATH);
            return true;
        } catch (error: unknown) {
            if (error instanceof HttpError && error.status === HttpError.UNAUTHENTICATED) return false;
            throw error;
        }
    }

    async startSignIn(returnTo: string): Promise<string> {
        const { url } = await this.http.post<SignInBody>(SIGN_IN_PATH, { body: { returnTo } });
        return url;
    }

    async signOut(): Promise<void> {
        await this.http.post(SIGN_OUT_PATH);
    }
}
