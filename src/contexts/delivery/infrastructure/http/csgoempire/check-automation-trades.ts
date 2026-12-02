export namespace CheckAutomationTrades {
    export type Response = Record<string, never>;
    export interface ErrorResponse {
        success: false;
        message: string;
        message_localized: { key: string };
    }
}
