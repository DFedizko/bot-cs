export namespace CreateDeposit {
    export interface Request {
        items: CreateDepositItem[];
    }
    export interface Response {
        success: true;
        data: CreateDepositReceipt[];
    }
    export type ErrorResponse = Record<string, never>;
}

export type CreateDepositItem = { id: number; coin_value: number } | { asset_id: number; coin_value: number };

export interface CreateDepositReceipt {
    item_id: number;
    tracking_code: string;
    tracking_expires_at: number;
    asset_id: number;
}
