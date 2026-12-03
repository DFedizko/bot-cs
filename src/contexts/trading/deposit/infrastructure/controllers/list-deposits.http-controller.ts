import type { QueryBus } from "@/packages/application/query-bus";
import type { HttpController } from "@/packages/infrastructure/http/http-controller";
import type { HttpRequest, HttpResponse, HttpServer } from "@/packages/infrastructure/http/http-server";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { HttpRequestInput } from "@/packages/infrastructure/http/http-request-input";
import type { Validator } from "@/packages/infrastructure/validation/validator";
import type { HttpRouteDoc } from "@/packages/infrastructure/http/docs/http-route.doc";
import { ListDepositsQuery } from "../../application/list-deposits/list-deposits.query";

export type ListDepositsInput = {
    accountId: number;
    page?: number;
    pageSize?: number;
};

export class ListDepositsHttpController implements HttpController {
    static readonly PATH = "/accounts/:accountId/deposits";

    constructor(
        httpServer: HttpServer,
        private readonly queryBus: QueryBus,
        private readonly validator: Validator<ListDepositsInput>,
        doc: HttpRouteDoc,
    ) {
        httpServer.get(ListDepositsHttpController.PATH, (request) => this.handle(request), { input: validator, doc });
    }

    async handle(request: HttpRequest): Promise<HttpResponse> {
        const input = this.validator.validate(HttpRequestInput.fromQuery(request));
        const body = await this.queryBus.ask(new ListDepositsQuery(input));
        return { status: HttpStatus.OK, body };
    }
}
