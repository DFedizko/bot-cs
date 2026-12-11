import type { QueryBus } from "@/packages/application/query-bus";
import type { HttpController } from "@/packages/infrastructure/http/http-controller";
import type { HttpRequest, HttpResponse, HttpServer } from "@/packages/infrastructure/http/http-server";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { HttpRequestInput } from "@/packages/infrastructure/http/http-request-input";
import type { Validator } from "@/packages/infrastructure/validation/validator";
import type { HttpRouteDoc } from "@/packages/infrastructure/http/docs/http-route.doc";
import { GetTradeRecordQuery } from "../../application/get-trade-record/get-trade-record.query";

export type GetTradeRecordInput = {
    tradeRecordId: string;
};

export class GetTradeRecordHttpController implements HttpController {
    static readonly PATH = "/trade-records/:tradeRecordId/timeline";

    constructor(
        httpServer: HttpServer,
        private readonly queryBus: QueryBus,
        private readonly validator: Validator<GetTradeRecordInput>,
        doc: HttpRouteDoc,
    ) {
        httpServer.get(GetTradeRecordHttpController.PATH, (request) => this.handle(request), { input: validator, doc });
    }

    async handle(request: HttpRequest): Promise<HttpResponse> {
        const input = this.validator.validate(HttpRequestInput.fromQuery(request));
        const body = await this.queryBus.ask(new GetTradeRecordQuery(input));
        return { status: HttpStatus.OK, body };
    }
}
