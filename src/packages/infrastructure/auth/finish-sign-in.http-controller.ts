import type { HttpRouteDoc } from "../http/docs/http-route.doc";
import type { HttpController } from "../http/http-controller";
import type { HttpRequest, HttpResponse, HttpServer } from "../http/http-server";
import type { SignInFlow } from "./sign-in-flow";

export class FinishSignInHttpController implements HttpController {
    static readonly PATH = "/auth/callback/google";

    constructor(
        httpServer: HttpServer,
        private readonly signInFlow: SignInFlow,
        doc: HttpRouteDoc,
    ) {
        httpServer.get(FinishSignInHttpController.PATH, (request) => this.handle(request), { doc, open: true });
    }

    async handle(request: HttpRequest): Promise<HttpResponse> {
        return this.signInFlow.finish(request);
    }
}
