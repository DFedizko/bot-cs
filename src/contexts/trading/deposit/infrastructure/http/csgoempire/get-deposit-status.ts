export namespace GetDepositStatus {
    export interface Request {
        trackingCode: string;
    }
    export interface Response {
        success: true;
        data: GetDepositStatusData;
    }
}

interface GetDepositStatusData {
    user_id: number;
    item_id: number | string;
    status: string;
    error: string | null;
    created_at: number;
    updated_at: number;
    tracking_expires_at: number;
    deposit_id: number;
}
