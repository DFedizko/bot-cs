import { DomainError } from "@/packages/error/domain-error";

export class FractionalBasisPointsError extends DomainError {
    constructor(field: string, basisPoints: number) {
        super({
            message: `The ${field} of a trade can't be ${basisPoints} basis points`,
            code: "FRACTIONAL_BASIS_POINTS",
        });
    }
}
