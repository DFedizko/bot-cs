export namespace UpdateAccessToken {
    export interface Request {
        access_token: string;
    }
    export interface Response {
        success: true;
    }
    export interface ErrorResponse {
        success: false;
        message: string;
        message_localized: UpdateAccessTokenMessage;
        data?: { access_token: string[] };
    }
}

interface UpdateAccessTokenMessage {
    key: string;
    params?: { access_token: string[] };
}
