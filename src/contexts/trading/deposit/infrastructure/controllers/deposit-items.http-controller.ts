import type { CommandBus } from "@/packages/application/command-bus";
import type { HttpController } from "@/packages/infrastructure/http/http-controller";
import type { HttpRequest, HttpResponse, HttpServer } from "@/packages/infrastructure/http/http-server";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { HttpRequestInput } from "@/packages/infrastructure/http/http-request-input";
import type { Validator } from "@/packages/infrastructure/validation/validator";
import type { HttpRouteDoc } from "@/packages/infrastructure/http/docs/http-route.doc";
import { DepositItemsCommand } from "../../application/deposit-items/deposit-items.command";
import type { DepositItemDTO } from "../../application/deposit-actions.gateway";

export type DepositItemsInput = {
    accountId: number;
    items: DepositItemDTO[];
};

export class DepositItemsHttpController implements HttpController {
    static readonly PATH = "/accounts/:accountId/deposits";

    constructor(
        httpServer: HttpServer,
        private readonly commandBus: CommandBus,
        private readonly validator: Validator<DepositItemsInput>,
        doc: HttpRouteDoc,
    ) {
        httpServer.post(DepositItemsHttpController.PATH, (request) => this.handle(request), { input: validator, doc });
    }

    async handle(request: HttpRequest): Promise<HttpResponse> {
        const { accountId, items } = this.validator.validate(HttpRequestInput.from(request));
        await this.commandBus.dispatch(new DepositItemsCommand(accountId, items));
        return { status: HttpStatus.OK };
    }
}
