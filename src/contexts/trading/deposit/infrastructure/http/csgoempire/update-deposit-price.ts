export namespace UpdateDepositPrice {
    export interface Request {
        depositIdOrAssetId: number;
        coin_value: number;
    }
    export interface Body {
        coin_value: number;
    }
    export interface Response {
        success: true;
    }
    export interface ErrorResponse {
        success: false;
        message: string;
        message_localized: { key: string };
        data: { error_key: null };
    }
}
