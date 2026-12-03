export namespace GetTrade {
    export interface Request {
        depositId: number;
        type: "deposit";
    }
    export interface Response {
        success: true;
        data: GetTradeDeposit;
    }
    export interface NotFoundResponse {
        success: true;
        data: { bid: null; deposit: null; withdrawal: null };
    }
}

export interface GetTradeDeposit {
    id: number;
    total_value: number;
    item_id: number;
}
