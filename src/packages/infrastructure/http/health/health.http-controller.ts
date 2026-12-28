import type { HttpRouteDoc } from "../docs/http-route.doc";
import type { HttpController } from "../http-controller";
import type { HttpResponse, HttpServer } from "../http-server";
import { HttpStatus } from "../http-status";
import { HealthStatus, type HealthResponse } from "./health.response";

type HealthHttpResponse = HttpResponse & { body: HealthResponse };

export class HealthHttpController implements HttpController<HealthHttpResponse> {
    static readonly PATH = "/health";
    private isReady = false;

    constructor(httpServer: HttpServer, doc: HttpRouteDoc) {
        httpServer.get(HealthHttpController.PATH, () => this.handle(), { doc, open: true });
    }

    markReady(): void {
        this.isReady = true;
    }

    async handle(): Promise<HealthHttpResponse> {
        return this.isReady
            ? { status: HttpStatus.OK, body: { status: HealthStatus.READY } }
            : { status: HttpStatus.SERVICE_UNAVAILABLE, body: { status: HealthStatus.STARTING } };
    }
}
