import type { HttpRequest } from "../http/http-server";

export type Session = {
    expiresAt: number;
};

export interface Authenticator {
    authenticate(request: HttpRequest): Promise<Session | null>;
}
