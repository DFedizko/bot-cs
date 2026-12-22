import { HttpClient, type HttpOptions } from "@/packages/infrastructure/http/http-client";
import type { HttpStatus } from "@/packages/infrastructure/http/http-status";

type Answer = () => Promise<unknown>;

export class FooHttpClient extends HttpClient {
    constructor(
        private readonly answer: Answer,
        private readonly status?: HttpStatus,
    ) {
        super();
    }

    get<TResult>(_path: string, options?: HttpOptions): Promise<TResult> {
        return this.respond<TResult>(options);
    }

    post<TResult>(_path: string, options?: HttpOptions): Promise<TResult> {
        return this.respond<TResult>(options);
    }

    patch<TResult>(_path: string, options?: HttpOptions): Promise<TResult> {
        return this.respond<TResult>(options);
    }

    put<TResult>(_path: string, options?: HttpOptions): Promise<TResult> {
        return this.respond<TResult>(options);
    }

    delete<TResult>(_path: string, options?: HttpOptions): Promise<TResult> {
        return this.respond<TResult>(options);
    }

    private async respond<TResult>(options?: HttpOptions): Promise<TResult> {
        const answer = (await this.answer()) as TResult;
        if (this.status !== undefined) options?.onStatus?.(this.status);
        return answer;
    }
}
