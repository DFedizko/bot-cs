import { BaseError } from "@/packages/building-blocks/base-error";

export class AcceptRefusedError extends BaseError {
    constructor(steamMessage: string, cause: unknown) {
        super({ message: steamMessage, code: "ACCEPT_REFUSED", cause });
    }
}
