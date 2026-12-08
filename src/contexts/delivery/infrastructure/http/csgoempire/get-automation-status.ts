export namespace GetAutomationStatus {
    export interface Response {
        success: true;
        data: GetAutomationStatusData;
    }
    export type ErrorResponse = Record<string, never>;
}

export interface GetAutomationStatusData {
    steam_id: string;
    trade_url: string;
    has_api_key: boolean;
    has_access_token: boolean;
    access_token_expires_at: string | null;
    automation_enabled_read_only: boolean;
}
