import type { CommandBus } from "@/packages/application/command-bus";
import type { HttpController } from "@/packages/infrastructure/http/http-controller";
import type { HttpRequest, HttpResponse, HttpServer } from "@/packages/infrastructure/http/http-server";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { HttpRequestInput } from "@/packages/infrastructure/http/http-request-input";
import type { Validator } from "@/packages/infrastructure/validation/validator";
import type { HttpRouteDoc } from "@/packages/infrastructure/http/docs/http-route.doc";
import { UpdateDepositPriceCommand } from "../../application/update-deposit-price/update-deposit-price.command";

export type UpdateDepositPriceInput = {
    accountId: number;
    depositId: number;
    coinValue: number;
};

export class UpdateDepositPriceHttpController implements HttpController {
    static readonly PATH = "/accounts/:accountId/deposits/:depositId";

    constructor(
        httpServer: HttpServer,
        private readonly commandBus: CommandBus,
        private readonly validator: Validator<UpdateDepositPriceInput>,
        doc: HttpRouteDoc,
    ) {
        httpServer.patch(UpdateDepositPriceHttpController.PATH, (request) => this.handle(request), {
            input: validator,
            doc,
        });
    }

    async handle(request: HttpRequest): Promise<HttpResponse> {
        const { accountId, depositId, coinValue } = this.validator.validate(HttpRequestInput.from(request));
        await this.commandBus.dispatch(new UpdateDepositPriceCommand(accountId, depositId, coinValue));
        return { status: HttpStatus.OK };
    }
}
