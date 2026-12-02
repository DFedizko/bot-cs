import type { CommandBus } from "@/packages/application/command-bus";
import type { HttpController } from "@/packages/infrastructure/http/http-controller";
import type { HttpRequest, HttpResponse, HttpServer } from "@/packages/infrastructure/http/http-server";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { HttpRequestInput } from "@/packages/infrastructure/http/http-request-input";
import type { Validator } from "@/packages/infrastructure/validation/validator";
import type { HttpRouteDoc } from "@/packages/infrastructure/http/docs/http-route.doc";
import { SellDepositNowCommand } from "../../application/sell-deposit-now/sell-deposit-now.command";

export type SellDepositNowInput = {
    accountId: number;
    depositId: number;
};

export class SellDepositNowHttpController implements HttpController {
    static readonly PATH = "/accounts/:accountId/deposits/:depositId/sell";

    constructor(
        httpServer: HttpServer,
        private readonly commandBus: CommandBus,
        private readonly validator: Validator<SellDepositNowInput>,
        doc: HttpRouteDoc,
    ) {
        httpServer.post(SellDepositNowHttpController.PATH, (request) => this.handle(request), {
            input: validator,
            doc,
        });
    }

    async handle(request: HttpRequest): Promise<HttpResponse> {
        const { accountId, depositId } = this.validator.validate(HttpRequestInput.from(request));
        await this.commandBus.dispatch(new SellDepositNowCommand(accountId, depositId));
        return { status: HttpStatus.OK };
    }
}
