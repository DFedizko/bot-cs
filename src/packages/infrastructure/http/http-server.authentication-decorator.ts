import type { Clock } from "@/packages/application/clock";
import type { Authenticator } from "../auth/authenticator";
import { UnauthenticatedError } from "../auth/unauthenticated.error";
import { UntrustedOriginError } from "../auth/untrusted-origin.error";
import { HttpErrorResponseDocs } from "./docs/http-error.response-docs";
import type { HttpResponseDoc } from "./docs/http-route.doc";
import type { Callback, HttpRequest, HttpResponse, HttpRouteOptions, HttpServer } from "./http-server";
import { SessionBoundStream } from "./session-bound-stream";

export class HttpServerAuthenticationDecorator implements HttpServer {
    constructor(
        private readonly server: HttpServer,
        private readonly authenticator: Authenticator,
        private readonly trustedOrigins: readonly string[],
        private readonly clock: Clock,
    ) {}

    get(path: string, callback: Callback, options?: HttpRouteOptions): void {
        this.server.get(path, this.requireSession(callback, options), this.documentReading(options));
    }

    post(path: string, callback: Callback, options?: HttpRouteOptions): void {
        this.server.post(path, this.protectChange(callback, options), this.documentChange(options));
    }

    patch(path: string, callback: Callback, options?: HttpRouteOptions): void {
        this.server.patch(path, this.protectChange(callback, options), this.documentChange(options));
    }

    put(path: string, callback: Callback, options?: HttpRouteOptions): void {
        this.server.put(path, this.protectChange(callback, options), this.documentChange(options));
    }

    delete(path: string, callback: Callback, options?: HttpRouteOptions): void {
        this.server.delete(path, this.protectChange(callback, options), this.documentChange(options));
    }

    listen(port: number, callback?: () => void): void {
        this.server.listen(port, callback);
    }

    port(): number {
        return this.server.port();
    }

    close(): Promise<void> {
        return this.server.close();
    }

    private requireSession(callback: Callback, options?: HttpRouteOptions): Callback {
        if (options?.open) return callback;
        return async (request) => {
            if (!(await this.isSignedIn(request))) throw new UnauthenticatedError();
            return this.bindToSession(request, await callback(request));
        };
    }

    private async isSignedIn(request: HttpRequest): Promise<boolean> {
        return (await this.authenticator.authenticate(request)) !== null;
    }

    private bindToSession(request: HttpRequest, response: HttpResponse): HttpResponse {
        if (!response.stream) return response;
        const isSignedIn = () => this.isSignedIn(request);
        return { ...response, stream: new SessionBoundStream(response.stream, isSignedIn, this.clock) };
    }

    private protectChange(callback: Callback, options?: HttpRouteOptions): Callback {
        const answer = this.requireSession(callback, options);
        return (request) => {
            this.rejectOtherSites(request);
            return answer(request);
        };
    }

    private rejectOtherSites({ headers }: HttpRequest): void {
        if (headers.origin !== undefined && !this.trustedOrigins.includes(headers.origin))
            throw new UntrustedOriginError();
    }

    private documentReading(options?: HttpRouteOptions): HttpRouteOptions | undefined {
        return options?.open ? options : this.addResponses(options, [HttpErrorResponseDocs.unauthenticated()]);
    }

    private documentChange(options?: HttpRouteOptions): HttpRouteOptions | undefined {
        return this.addResponses(this.documentReading(options), [HttpErrorResponseDocs.untrustedOrigin()]);
    }

    private addResponses(options: HttpRouteOptions | undefined, added: HttpResponseDoc[]): typeof options {
        if (!options?.doc) return options;
        return { ...options, doc: { ...options.doc, responses: [...options.doc.responses, ...added] } };
    }
}
