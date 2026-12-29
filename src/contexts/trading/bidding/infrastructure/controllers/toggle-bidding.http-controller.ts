import type { CommandBus } from "@/packages/application/command-bus";
import type { HttpRouteDoc } from "@/packages/infrastructure/http/docs/http-route.doc";
import type { HttpController } from "@/packages/infrastructure/http/http-controller";
import { HttpRequestInput } from "@/packages/infrastructure/http/http-request-input";
import type { HttpRequest, HttpResponse, HttpServer } from "@/packages/infrastructure/http/http-server";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import type { Validator } from "@/packages/infrastructure/validation/validator";
import { ToggleBiddingCommand } from "../../application/toggle-bidding/toggle-bidding.command";

export type ToggleBiddingInput = {
    accountId: number;
    paused: boolean;
};

export class ToggleBiddingHttpController implements HttpController {
    static readonly PATH = "/accounts/:accountId/bidding";

    constructor(
        httpServer: HttpServer,
        private readonly commandBus: CommandBus,
        private readonly validator: Validator<ToggleBiddingInput>,
        doc: HttpRouteDoc,
    ) {
        httpServer.patch(ToggleBiddingHttpController.PATH, (request) => this.handle(request), {
            input: validator,
            doc,
        });
    }

    async handle(request: HttpRequest): Promise<HttpResponse> {
        const input = this.validator.validate(HttpRequestInput.from(request));
        await this.commandBus.dispatch(new ToggleBiddingCommand(input));
        return { status: HttpStatus.OK };
    }
}
