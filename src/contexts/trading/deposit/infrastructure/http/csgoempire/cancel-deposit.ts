export namespace CancelDeposit {
    export interface Request {
        deposit_id: number;
    }
    export interface Response {
        success: true;
    }
    export type ErrorResponse = Record<string, never>;
}
