import type {
    GetAutomationStatus,
    GetAutomationStatusData,
} from "@/contexts/delivery/infrastructure/http/csgoempire/get-automation-status";
import type { UpdateAccessToken } from "@/contexts/delivery/infrastructure/http/csgoempire/update-access-token";
import type { CheckAutomationTrades } from "@/contexts/delivery/infrastructure/http/csgoempire/check-automation-trades";

export const TRACKED_STEAM_ID = "76561118883215332";
export const STEAM_ACCESS_TOKEN = "eyJ0eXAiOiJKV1QiLCJhbGciOiJFZERTQSJ9.tracking.token";
export const INVALID_ACCESS_TOKEN = "not-a-steam-access-token";

export const automationStatusData = (overrides: Partial<GetAutomationStatusData> = {}): GetAutomationStatusData => ({
    steam_id: TRACKED_STEAM_ID,
    trade_url: "https://steamcommunity.com/tradeoffer/new/?partner=1033332211&token=So-S31aK",
    has_api_key: false,
    has_access_token: true,
    access_token_expires_at: "2025-01-10T03:37:29.000000Z",
    automation_enabled_read_only: true,
    ...overrides,
});

export const automationStatus = (overrides: Partial<GetAutomationStatusData> = {}) =>
    ({ success: true, data: automationStatusData(overrides) }) satisfies GetAutomationStatus.Response;

export const updateAccessTokenRequest = { access_token: STEAM_ACCESS_TOKEN } satisfies UpdateAccessToken.Request;
export const updateAccessTokenSuccess = { success: true } satisfies UpdateAccessToken.Response;
export const updateAccessTokenInvalid = {
    success: false,
    message: "Invalid access token",
    message_localized: { key: "modals.trade_automation.errors.invalid_access_token" },
} satisfies UpdateAccessToken.ErrorResponse;
export const updateAccessTokenMissing = {
    success: false,
    message: "Bad request. Please check your input and try again.",
    message_localized: {
        key: "errors.validation_error",
        params: { access_token: ["validation.the_access_token_field_is_required"] },
    },
    data: { access_token: ["The access token field is required."] },
} satisfies UpdateAccessToken.ErrorResponse;

export const checkTradesSuccess = {} satisfies CheckAutomationTrades.Response;
export const checkTradesAutomationDisabled = {
    success: false,
    message: "Trade automation is not enabled on your account",
    message_localized: { key: "modals.trade_automation.errors.automation_disabled" },
} satisfies CheckAutomationTrades.ErrorResponse;
