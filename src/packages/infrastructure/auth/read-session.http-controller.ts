import type { HttpRouteDoc } from "../http/docs/http-route.doc";
import type { HttpController } from "../http/http-controller";
import type { HttpRequest, HttpResponse, HttpServer } from "../http/http-server";
import { HttpStatus } from "../http/http-status";
import type { Authenticator } from "./authenticator";
import { UnauthenticatedError } from "./unauthenticated.error";

export class ReadSessionHttpController implements HttpController {
    static readonly PATH = "/auth/session";

    constructor(
        httpServer: HttpServer,
        private readonly authenticator: Authenticator,
        doc: HttpRouteDoc,
    ) {
        httpServer.get(ReadSessionHttpController.PATH, (request) => this.handle(request), { doc });
    }

    async handle(request: HttpRequest): Promise<HttpResponse> {
        const session = await this.authenticator.authenticate(request);
        if (!session) throw new UnauthenticatedError();
        return { status: HttpStatus.OK, body: session };
    }
}
