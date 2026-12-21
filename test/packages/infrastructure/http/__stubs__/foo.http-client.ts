import { HttpClient } from "@/packages/infrastructure/http/http-client";

type Answer = () => Promise<unknown>;

export class FooHttpClient extends HttpClient {
    constructor(private readonly answer: Answer) {
        super();
    }

    get<TResult>(): Promise<TResult> {
        return this.answer() as Promise<TResult>;
    }

    post<TResult>(): Promise<TResult> {
        return this.answer() as Promise<TResult>;
    }

    patch<TResult>(): Promise<TResult> {
        return this.answer() as Promise<TResult>;
    }

    put<TResult>(): Promise<TResult> {
        return this.answer() as Promise<TResult>;
    }

    delete<TResult>(): Promise<TResult> {
        return this.answer() as Promise<TResult>;
    }
}
