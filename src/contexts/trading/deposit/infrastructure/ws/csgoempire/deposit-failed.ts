export interface DepositFailedResponseData {
    success: false;
    message: string;
    error_key: string;
    item_id: number;
}

export interface DepositFailure {
    response: {
        data: DepositFailedResponseData;
        status: number;
        statusText: string;
    };
}

export type DepositFailedEvent = DepositFailure[];
