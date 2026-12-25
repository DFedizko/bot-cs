import type { HttpRouteDoc } from "../http/docs/http-route.doc";
import type { HttpController } from "../http/http-controller";
import type { HttpRequest, HttpResponse, HttpServer } from "../http/http-server";
import type { SignInFlow } from "./sign-in-flow";

export class SignOutHttpController implements HttpController {
    static readonly PATH = "/auth/sign-out";

    constructor(
        httpServer: HttpServer,
        private readonly signInFlow: SignInFlow,
        doc: HttpRouteDoc,
    ) {
        httpServer.post(SignOutHttpController.PATH, (request) => this.handle(request), { doc });
    }

    async handle(request: HttpRequest): Promise<HttpResponse> {
        return this.signInFlow.signOut(request);
    }
}
