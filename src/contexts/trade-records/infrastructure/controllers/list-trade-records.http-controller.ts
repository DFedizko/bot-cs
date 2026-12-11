import type { QueryBus } from "@/packages/application/query-bus";
import type { HttpController } from "@/packages/infrastructure/http/http-controller";
import type { HttpRequest, HttpResponse, HttpServer } from "@/packages/infrastructure/http/http-server";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { HttpRequestInput } from "@/packages/infrastructure/http/http-request-input";
import type { Validator } from "@/packages/infrastructure/validation/validator";
import type { HttpRouteDoc } from "@/packages/infrastructure/http/docs/http-route.doc";
import {
    ListTradeRecordsQuery,
    type ListTradeRecordsOptions,
} from "../../application/list-trade-records/list-trade-records.query";

export type ListTradeRecordsInput = ListTradeRecordsOptions;

export class ListTradeRecordsHttpController implements HttpController {
    static readonly PATH = "/trade-records";

    constructor(
        httpServer: HttpServer,
        private readonly queryBus: QueryBus,
        private readonly validator: Validator<ListTradeRecordsInput>,
        doc: HttpRouteDoc,
    ) {
        httpServer.get(ListTradeRecordsHttpController.PATH, (request) => this.handle(request), {
            input: validator,
            doc,
        });
    }

    async handle(request: HttpRequest): Promise<HttpResponse> {
        const input = this.validator.validate(HttpRequestInput.fromQuery(request));
        const body = await this.queryBus.ask(new ListTradeRecordsQuery(input));
        return { status: HttpStatus.OK, body };
    }
}
