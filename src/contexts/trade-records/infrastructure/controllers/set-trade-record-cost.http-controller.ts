import type { CommandBus } from "@/packages/application/command-bus";
import type { HttpController } from "@/packages/infrastructure/http/http-controller";
import type { HttpRequest, HttpResponse, HttpServer } from "@/packages/infrastructure/http/http-server";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { HttpRequestInput } from "@/packages/infrastructure/http/http-request-input";
import type { Validator } from "@/packages/infrastructure/validation/validator";
import type { HttpRouteDoc } from "@/packages/infrastructure/http/docs/http-route.doc";
import { SetCostCommand } from "../../application/set-cost/set-cost.command";

export type SetTradeRecordCostInput = {
    tradeRecordId: string;
    purchaseCents: number;
};

export class SetTradeRecordCostHttpController implements HttpController {
    static readonly PATH = "/trade-records/:tradeRecordId/cost";

    constructor(
        httpServer: HttpServer,
        private readonly commandBus: CommandBus,
        private readonly validator: Validator<SetTradeRecordCostInput>,
        doc: HttpRouteDoc,
    ) {
        httpServer.put(SetTradeRecordCostHttpController.PATH, (request) => this.handle(request), {
            input: validator,
            doc,
        });
    }

    async handle(request: HttpRequest): Promise<HttpResponse> {
        const input = this.validator.validate(HttpRequestInput.from(request));
        await this.commandBus.dispatch(new SetCostCommand(input));
        return { status: HttpStatus.OK };
    }
}
