import type { HttpRouteDoc } from "../http/docs/http-route.doc";
import type { HttpController } from "../http/http-controller";
import { HttpRequestInput } from "../http/http-request-input";
import type { HttpRequest, HttpResponse, HttpServer } from "../http/http-server";
import type { Validator } from "../validation/validator";
import type { SignInFlow, SignInStart } from "./sign-in-flow";

export class StartSignInHttpController implements HttpController {
    static readonly PATH = "/auth/sign-in";

    constructor(
        httpServer: HttpServer,
        private readonly signInFlow: SignInFlow,
        private readonly validator: Validator<SignInStart>,
        doc: HttpRouteDoc,
    ) {
        httpServer.post(StartSignInHttpController.PATH, (request) => this.handle(request), {
            input: validator,
            doc,
            open: true,
        });
    }

    async handle(request: HttpRequest): Promise<HttpResponse> {
        return this.signInFlow.start(request, this.validator.validate(HttpRequestInput.from(request)));
    }
}
