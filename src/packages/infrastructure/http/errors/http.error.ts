import { BaseError, BaseErrorProps } from "@/packages/building-blocks/base-error";
import { HttpStatus } from "../http-status";

interface HttpErrorProps extends BaseErrorProps {
    status?: HttpStatus;
    responseBody?: unknown;
    responded?: boolean;
}

export class HttpError extends BaseError {
    public readonly httpStatus: HttpStatus;
    public readonly responseBody?: unknown;
    public readonly responded: boolean;
    constructor(props?: HttpErrorProps) {
        super({
            message: props?.message ?? "Internal server error",
            code: props?.code ?? "INTERNAL_SERVER_ERROR",
            cause: props?.cause,
        });
        this.responded = props?.responded ?? true;
        this.httpStatus = props?.status ?? HttpStatus.INTERNAL_SERVER_ERROR;
        if (props?.responseBody !== undefined) this.responseBody = props.responseBody;
    }

    networkCode(): string {
        const code = (this.cause as { code?: unknown } | undefined)?.code;
        return typeof code === "string" ? code : this.message;
    }
}
