import type { LogFields, Logger } from "@/packages/application/logger";
import type { Stopwatch } from "@/packages/application/stopwatch";
import { HttpClient, type HttpOptions } from "./http-client";
import type { HttpHeaders } from "./http-headers";
import { HttpMethod } from "./http-method";
import { HttpStatus } from "./http-status";
import { HttpError } from "./errors/http.error";

const NO_BODY = undefined;

export type HttpCallEvents = { call: string; callFailed: string };

export class HttpClientLoggingDecorator extends HttpClient {
    constructor(
        private readonly httpClient: HttpClient,
        private readonly logger: Logger,
        private readonly stopwatch: Stopwatch,
        private readonly events: HttpCallEvents,
    ) {
        super();
    }

    get<TResult, THeaders extends HttpHeaders = HttpHeaders>(
        path: string,
        options?: Omit<HttpOptions<undefined, THeaders>, "body">,
    ): Promise<TResult> {
        return this.observe(HttpMethod.GET, path, NO_BODY, () => this.httpClient.get<TResult, THeaders>(path, options));
    }

    post<TResult, TBody = unknown, THeaders extends HttpHeaders = HttpHeaders>(
        path: string,
        options?: HttpOptions<TBody, THeaders>,
    ): Promise<TResult> {
        return this.observe(HttpMethod.POST, path, options?.body, () =>
            this.httpClient.post<TResult, TBody, THeaders>(path, options),
        );
    }

    patch<TResult, TBody = unknown, THeaders extends HttpHeaders = HttpHeaders>(
        path: string,
        options?: HttpOptions<TBody, THeaders>,
    ): Promise<TResult> {
        return this.observe(HttpMethod.PATCH, path, options?.body, () =>
            this.httpClient.patch<TResult, TBody, THeaders>(path, options),
        );
    }

    put<TResult, TBody = unknown, THeaders extends HttpHeaders = HttpHeaders>(
        path: string,
        options?: HttpOptions<TBody, THeaders>,
    ): Promise<TResult> {
        return this.observe(HttpMethod.PUT, path, options?.body, () =>
            this.httpClient.put<TResult, TBody, THeaders>(path, options),
        );
    }

    delete<TResult, THeaders extends HttpHeaders = HttpHeaders>(
        path: string,
        options?: Omit<HttpOptions<undefined, THeaders>, "body">,
    ): Promise<TResult> {
        return this.observe(HttpMethod.DELETE, path, NO_BODY, () =>
            this.httpClient.delete<TResult, THeaders>(path, options),
        );
    }

    private async observe<TResult>(
        method: HttpMethod,
        path: string,
        requestBody: unknown,
        call: () => Promise<TResult>,
    ): Promise<TResult> {
        const elapsed = this.stopwatch.start();
        try {
            const response = await call();
            this.logger.debug(this.events.call, {
                method,
                path,
                latencyMs: elapsed(),
                requestBody,
                responseBody: response,
            });
            return response;
        } catch (error: unknown) {
            this.logFailure({ method, path, latencyMs: elapsed(), requestBody }, error);
            throw error;
        }
    }

    private logFailure(call: LogFields, error: unknown): void {
        if (!(error instanceof HttpError)) return this.logger.error(this.events.callFailed, call, error);
        const fields = { ...call, status: error.httpStatus, responseBody: error.responseBody };
        if (this.isServerFailure(error)) return this.logger.error(this.events.callFailed, fields, error);
        this.logger.warn(this.events.callFailed, fields, error);
    }

    private isServerFailure(error: HttpError): boolean {
        return error.httpStatus >= HttpStatus.INTERNAL_SERVER_ERROR;
    }
}
