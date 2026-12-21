import type { QueryBus } from "@/packages/application/query-bus";
import type { HttpController } from "@/packages/infrastructure/http/http-controller";
import type { HttpRequest, HttpResponse, HttpServer } from "@/packages/infrastructure/http/http-server";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { HttpRequestInput } from "@/packages/infrastructure/http/http-request-input";
import type { Validator } from "@/packages/infrastructure/validation/validator";
import type { HttpRouteDoc } from "@/packages/infrastructure/http/docs/http-route.doc";
import type { DashboardOptions } from "../../application/trades-period";
import { ShowProfitOverTimeQuery } from "../../application/show-profit-over-time/show-profit-over-time.query";

export type ProfitOverTimeInput = DashboardOptions;

export class ProfitOverTimeHttpController implements HttpController {
    static readonly PATH = "/accounts/:accountId/trade-records/profit-over-time";

    constructor(
        httpServer: HttpServer,
        private readonly queryBus: QueryBus,
        private readonly validator: Validator<ProfitOverTimeInput>,
        doc: HttpRouteDoc,
    ) {
        httpServer.get(ProfitOverTimeHttpController.PATH, (request) => this.handle(request), { input: validator, doc });
    }

    async handle(request: HttpRequest): Promise<HttpResponse> {
        const input = this.validator.validate(HttpRequestInput.fromQuery(request));
        const body = await this.queryBus.ask(new ShowProfitOverTimeQuery(input));
        return { status: HttpStatus.OK, body };
    }
}
