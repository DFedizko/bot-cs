import type { HttpHeaders } from "./http-headers";
import type { HttpStatus } from "./http-status";

export type HttpClientOptions = {
    keepAlive?: boolean;
    defaultHeaders?: HttpHeaders;
};

export type HttpOptions<TBody = unknown, THeaders = HttpHeaders> = {
    body?: TBody;
    headers?: THeaders;
    withCredentials?: boolean;
    timeoutMs?: number;
    onStatus?: (status: HttpStatus) => void;
};

export abstract class HttpClient {
    protected cookies = new Map<string, string>();
    abstract get<TResult, THeaders extends HttpHeaders = HttpHeaders>(
        path: string,
        options?: Omit<HttpOptions<undefined, THeaders>, "body">,
    ): Promise<TResult>;
    abstract post<TResult, TBody = unknown, THeaders extends HttpHeaders = HttpHeaders>(
        path: string,
        options?: HttpOptions<TBody, THeaders>,
    ): Promise<TResult>;
    abstract patch<TResult, TBody = unknown, THeaders extends HttpHeaders = HttpHeaders>(
        path: string,
        options?: HttpOptions<TBody, THeaders>,
    ): Promise<TResult>;
    abstract put<TResult, TBody = unknown, THeaders extends HttpHeaders = HttpHeaders>(
        path: string,
        options?: HttpOptions<TBody, THeaders>,
    ): Promise<TResult>;
    abstract delete<TResult, THeaders extends HttpHeaders = HttpHeaders>(
        path: string,
        options?: Omit<HttpOptions<undefined, THeaders>, "body">,
    ): Promise<TResult>;

    protected timeoutSignal(timeoutMs?: number): AbortSignal | undefined {
        return timeoutMs === undefined ? undefined : AbortSignal.timeout(timeoutMs);
    }

    protected storeCookies(setCookies: string[]) {
        for (const raw of setCookies) {
            const [name, value] = raw.split(";")[0].split("=");
            if (value) {
                this.cookies.set(name, value);
            } else {
                this.cookies.delete(name);
            }
        }
    }

    protected cookieHeader(): string {
        return [...this.cookies].map(([n, v]) => `${n}=${v}`).join("; ");
    }
}
