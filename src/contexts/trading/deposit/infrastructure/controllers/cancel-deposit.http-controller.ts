import type { CommandBus } from "@/packages/application/command-bus";
import type { HttpController } from "@/packages/infrastructure/http/http-controller";
import type { HttpRequest, HttpResponse, HttpServer } from "@/packages/infrastructure/http/http-server";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { HttpRequestInput } from "@/packages/infrastructure/http/http-request-input";
import type { Validator } from "@/packages/infrastructure/validation/validator";
import type { HttpRouteDoc } from "@/packages/infrastructure/http/docs/http-route.doc";
import { CancelDepositCommand } from "../../application/cancel-deposit/cancel-deposit.command";

export type CancelDepositInput = {
    accountId: number;
    depositId: number;
};

export class CancelDepositHttpController implements HttpController {
    static readonly PATH = "/accounts/:accountId/deposits/:depositId/cancel";

    constructor(
        httpServer: HttpServer,
        private readonly commandBus: CommandBus,
        private readonly validator: Validator<CancelDepositInput>,
        doc: HttpRouteDoc,
    ) {
        httpServer.post(CancelDepositHttpController.PATH, (request) => this.handle(request), { input: validator, doc });
    }

    async handle(request: HttpRequest): Promise<HttpResponse> {
        const { accountId, depositId } = this.validator.validate(HttpRequestInput.from(request));
        await this.commandBus.dispatch(new CancelDepositCommand(accountId, depositId));
        return { status: HttpStatus.OK };
    }
}
