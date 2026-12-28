import { HttpClient } from "@/shared/lib/http/http-client";
import type { HttpHeaders, HttpOptions, HttpReadOptions } from "@/shared/lib/http/http-client";
import { HttpError } from "@/shared/lib/http/http-error";

export class HttpClientAuthenticationDecorator extends HttpClient {
    constructor(
        private readonly inner: HttpClient,
        private readonly onSignedOut: () => void,
    ) {
        super();
    }

    get<TResult, THeaders extends HttpHeaders = HttpHeaders>(path: string, options?: HttpReadOptions<THeaders>) {
        return this.watch(this.inner.get<TResult, THeaders>(path, options));
    }

    post<TResult, TBody = unknown, THeaders extends HttpHeaders = HttpHeaders>(
        path: string,
        options?: HttpOptions<TBody, THeaders>,
    ) {
        return this.watch(this.inner.post<TResult, TBody, THeaders>(path, options));
    }

    put<TResult, TBody = unknown, THeaders extends HttpHeaders = HttpHeaders>(
        path: string,
        options?: HttpOptions<TBody, THeaders>,
    ) {
        return this.watch(this.inner.put<TResult, TBody, THeaders>(path, options));
    }

    patch<TResult, TBody = unknown, THeaders extends HttpHeaders = HttpHeaders>(
        path: string,
        options?: HttpOptions<TBody, THeaders>,
    ) {
        return this.watch(this.inner.patch<TResult, TBody, THeaders>(path, options));
    }

    delete<TResult, THeaders extends HttpHeaders = HttpHeaders>(path: string, options?: HttpReadOptions<THeaders>) {
        return this.watch(this.inner.delete<TResult, THeaders>(path, options));
    }

    private async watch<TResult>(answer: Promise<TResult>): Promise<TResult> {
        try {
            return await answer;
        } catch (error: unknown) {
            if (error instanceof HttpError && error.status === HttpError.UNAUTHENTICATED) this.onSignedOut();
            throw error;
        }
    }
}
