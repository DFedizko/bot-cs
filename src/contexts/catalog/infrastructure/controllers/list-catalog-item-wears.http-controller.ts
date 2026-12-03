import type { QueryBus } from "@/packages/application/query-bus";
import type { HttpController } from "@/packages/infrastructure/http/http-controller";
import type { HttpRequest, HttpResponse, HttpServer } from "@/packages/infrastructure/http/http-server";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { HttpRequestInput } from "@/packages/infrastructure/http/http-request-input";
import type { Validator } from "@/packages/infrastructure/validation/validator";
import type { HttpRouteDoc } from "@/packages/infrastructure/http/docs/http-route.doc";
import { ListCatalogItemWearsQuery } from "../../application/list-catalog-item-wears/list-catalog-item-wears.query";

export type ListCatalogItemWearsInput = {
    marketHashName: string;
};

export class ListCatalogItemWearsHttpController implements HttpController {
    static readonly PATH = "/catalog/items/wears";

    constructor(
        httpServer: HttpServer,
        private readonly queryBus: QueryBus,
        private readonly validator: Validator<ListCatalogItemWearsInput>,
        doc: HttpRouteDoc,
    ) {
        httpServer.get(ListCatalogItemWearsHttpController.PATH, (request) => this.handle(request), {
            input: validator,
            doc,
        });
    }

    async handle(request: HttpRequest): Promise<HttpResponse> {
        const input = this.validator.validate(HttpRequestInput.fromQuery(request));
        const body = await this.queryBus.ask(new ListCatalogItemWearsQuery(input));
        return { status: HttpStatus.OK, body };
    }
}
