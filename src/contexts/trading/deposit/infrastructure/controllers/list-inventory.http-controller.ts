import type { QueryBus } from "@/packages/application/query-bus";
import type { HttpController } from "@/packages/infrastructure/http/http-controller";
import type { HttpRequest, HttpResponse, HttpServer } from "@/packages/infrastructure/http/http-server";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { HttpRequestInput } from "@/packages/infrastructure/http/http-request-input";
import type { Validator } from "@/packages/infrastructure/validation/validator";
import type { HttpRouteDoc } from "@/packages/infrastructure/http/docs/http-route.doc";
import { ListInventoryQuery } from "../../application/list-inventory/list-inventory.query";

export type ListInventoryInput = {
    accountId: number;
    page?: number;
    pageSize?: number;
};

export class ListInventoryHttpController implements HttpController {
    static readonly PATH = "/accounts/:accountId/inventory";

    constructor(
        httpServer: HttpServer,
        private readonly queryBus: QueryBus,
        private readonly validator: Validator<ListInventoryInput>,
        doc: HttpRouteDoc,
    ) {
        httpServer.get(ListInventoryHttpController.PATH, (request) => this.handle(request), { input: validator, doc });
    }

    async handle(request: HttpRequest): Promise<HttpResponse> {
        const input = this.validator.validate(HttpRequestInput.fromQuery(request));
        const body = await this.queryBus.ask(new ListInventoryQuery(input));
        return { status: HttpStatus.OK, body };
    }
}
