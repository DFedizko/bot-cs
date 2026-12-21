import type { Logger } from "@/packages/application/logger";
import { PACKAGES_LOG_EVENTS } from "@/packages/application/log-events";
import type { HttpErrorMapper } from "./http-error.mapper";
import type { HttpResponse } from "./http-server";
import { HttpStatus } from "./http-status";

export class HttpErrorMapperLoggingDecorator implements HttpErrorMapper {
    constructor(
        private readonly errorMapper: HttpErrorMapper,
        private readonly logger: Logger,
    ) {}

    map(error: unknown): HttpResponse {
        const response = this.errorMapper.map(error);
        if (this.isServerError(response)) this.logger.error(PACKAGES_LOG_EVENTS.API_REQUEST_FAILED, {}, error);
        return response;
    }

    private isServerError(response: HttpResponse): boolean {
        return (response.status ?? HttpStatus.OK) >= HttpStatus.INTERNAL_SERVER_ERROR;
    }
}
