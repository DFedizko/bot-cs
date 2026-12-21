import { BaseError, BaseErrorProps } from "@/packages/building-blocks/base-error";
import { HttpStatus } from "../http-status";

interface HttpErrorProps extends BaseErrorProps {
    status?: HttpStatus;
    responseBody?: unknown;
}

export class HttpError extends BaseError {
    public readonly httpStatus: HttpStatus;
    public readonly responseBody?: unknown;
    constructor(props?: HttpErrorProps) {
        super({ message: props?.message ?? "Internal server error", code: props?.code ?? "INTERNAL_SERVER_ERROR" });
        this.httpStatus = props?.status ?? HttpStatus.INTERNAL_SERVER_ERROR;
        if (props?.responseBody !== undefined) this.responseBody = props.responseBody;
    }
}
