import type { HttpHeaders } from "./http-headers";
import { HttpStatus } from "./http-status";
import type { Validator } from "../validation/validator";
import type { HttpRouteDoc } from "./docs/http-route.doc";

export type Cookie = {
    value: string;
    maxAge?: number; // in seconds
    path?: string;
    httpOnly?: boolean;
    secure?: boolean;
    sameSite?: "strict" | "lax" | "none";
};

export type HttpSearchParams = Record<string, string | string[]>;

export type HttpRequest = {
    params: Record<string, string>;
    searchParams: HttpSearchParams;
    headers: HttpHeaders;
    cookies: Record<string, string>;
    body: unknown;
};

export type HttpResponse = {
    status?: HttpStatus;
    body?: unknown;
    stream?: AsyncIterable<string>;
    headers?: HttpHeaders;
    cookies?: Record<string, Cookie>;
    clearCookies?: string[];
};

export type Callback = (req: HttpRequest) => HttpResponse | Promise<HttpResponse>;

export type HttpRouteOptions = {
    input?: Validator<unknown>;
    doc?: HttpRouteDoc;
    open?: boolean;
};

export interface HttpServer {
    get(path: string, callback: Callback, options?: HttpRouteOptions): void;
    post(path: string, callback: Callback, options?: HttpRouteOptions): void;
    patch(path: string, callback: Callback, options?: HttpRouteOptions): void;
    put(path: string, callback: Callback, options?: HttpRouteOptions): void;
    delete(path: string, callback: Callback, options?: HttpRouteOptions): void;
    listen(port: number, callback?: () => void): void;
    port(): number;
    close(): Promise<void>;
}
