// Docs: https://docs.csgoempire.com/reference/update-token.md, get-status.md, check-trades.md, checked 2026-12-02.
import type { CsgTradeTrackingHttp } from "@/contexts/delivery/infrastructure/http/csgoempire/csg-trade-tracking.http";
import type {
    GetAutomationStatus,
    GetAutomationStatusData,
} from "@/contexts/delivery/infrastructure/http/csgoempire/get-automation-status";
import type { UpdateAccessToken } from "@/contexts/delivery/infrastructure/http/csgoempire/update-access-token";
import type { CheckAutomationTrades } from "@/contexts/delivery/infrastructure/http/csgoempire/check-automation-trades";
import type { Clock } from "@/contexts/delivery/infrastructure/tracking/clock";
import { HttpError } from "@/packages/infrastructure/http/errors/http.error";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import {
    automationStatusData,
    checkTradesAutomationDisabled,
    checkTradesSuccess,
    updateAccessTokenInvalid,
    updateAccessTokenMissing,
    updateAccessTokenSuccess,
} from "./__mocks__/trade-tracking.mock";

export type CsgTradeTrackingScenario = {
    status?: GetAutomationStatusData;
    rejectedTokens?: readonly string[];
    tokenLifetimeMs?: number;
};

const TOKEN_LIFETIME_MS = 24 * 60 * 60 * 1000;
const ISO_MILLIS_END = "Z";
const CSG_MICROS_END = "000Z";

export class CsgTradeTrackingHttpFakeAdapter implements CsgTradeTrackingHttp {
    private status: GetAutomationStatusData;

    constructor(
        private readonly clock: Clock,
        private readonly scenario: CsgTradeTrackingScenario = {},
    ) {
        this.status = structuredClone(scenario.status ?? automationStatusData());
    }

    async updateAccessToken(request: UpdateAccessToken.Request): Promise<UpdateAccessToken.Response> {
        if (!request.access_token) throw this.refusal(HttpStatus.UNPROCESSABLE_ENTITY, updateAccessTokenMissing);
        if (this.scenario.rejectedTokens?.includes(request.access_token))
            throw this.refusal(HttpStatus.BAD_REQUEST, updateAccessTokenInvalid);
        this.status = { ...this.status, has_access_token: true, access_token_expires_at: this.expiryFromNow() };
        return { ...updateAccessTokenSuccess };
    }

    async getAutomationStatus(): Promise<GetAutomationStatus.Response> {
        return { success: true, data: structuredClone(this.status) };
    }

    async checkAutomationTrades(): Promise<CheckAutomationTrades.Response> {
        if (!this.status.has_access_token) throw this.refusal(HttpStatus.BAD_REQUEST, checkTradesAutomationDisabled);
        return { ...checkTradesSuccess };
    }

    private expiryFromNow(): string {
        return new Date(this.clock.now() + (this.scenario.tokenLifetimeMs ?? TOKEN_LIFETIME_MS))
            .toISOString()
            .replace(ISO_MILLIS_END, CSG_MICROS_END);
    }

    private refusal(status: HttpStatus, body: { message: string; message_localized: { key: string } }): HttpError {
        return new HttpError({ message: body.message, code: body.message_localized.key, status });
    }
}
