import type { GetAutomationStatus } from "@/contexts/delivery/infrastructure/http/csgoempire/get-automation-status";
import type { UpdateAccessToken } from "@/contexts/delivery/infrastructure/http/csgoempire/update-access-token";
import type { CheckAutomationTrades } from "@/contexts/delivery/infrastructure/http/csgoempire/check-automation-trades";
import { HttpError } from "@/packages/infrastructure/http/errors/http.error";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { ClockFakeAdapter } from "../../scheduling/clock.fake-adapter";
import { CsgTradeTrackingHttpFakeAdapter } from "./csg-trade-tracking.http.fake-adapter";
import {
    INVALID_ACCESS_TOKEN,
    STEAM_ACCESS_TOKEN,
    automationStatus,
    checkTradesAutomationDisabled,
    checkTradesSuccess,
    updateAccessTokenInvalid,
    updateAccessTokenMissing,
    updateAccessTokenSuccess,
} from "./__mocks__/trade-tracking.mock";

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const NO_TOKEN = { has_access_token: false, access_token_expires_at: null };
const EMPTY_TOKEN = "";

const trackingHttp = (status = automationStatus().data) =>
    new CsgTradeTrackingHttpFakeAdapter(new ClockFakeAdapter(), { status });

const rejectionOf = (call: Promise<unknown>): Promise<HttpError> =>
    call.then(
        () => undefined as never,
        (error) => error,
    );

describe("CsgTradeTrackingHttp", () => {
    it("Should give the documented automation status", async () => {
        const response = await trackingHttp().getAutomationStatus();

        expectTypeOf(response).toEqualTypeOf<GetAutomationStatus.Response>();
        expect(response).toEqual(automationStatus());
    });

    it("Should accept a valid access token", async () => {
        const response = await trackingHttp().updateAccessToken({ access_token: STEAM_ACCESS_TOKEN });

        expectTypeOf(response).toEqualTypeOf<UpdateAccessToken.Response>();
        expect(response).toEqual(updateAccessTokenSuccess);
    });

    it("Should track trades for a day after a token update", async () => {
        const clock = new ClockFakeAdapter();
        const http = new CsgTradeTrackingHttpFakeAdapter(clock, { status: automationStatus(NO_TOKEN).data });

        await http.updateAccessToken({ access_token: STEAM_ACCESS_TOKEN });

        expect((await http.getAutomationStatus()).data).toMatchObject({
            has_access_token: true,
            access_token_expires_at: new Date(clock.now() + DAY_MS).toISOString().replace("Z", "000Z"),
        });
    });

    it("Should track trades for the scenario's token lifetime", async () => {
        const clock = new ClockFakeAdapter();
        const http = new CsgTradeTrackingHttpFakeAdapter(clock, { tokenLifetimeMs: HOUR_MS });

        await http.updateAccessToken({ access_token: STEAM_ACCESS_TOKEN });

        expect((await http.getAutomationStatus()).data.access_token_expires_at).toBe(
            new Date(clock.now() + HOUR_MS).toISOString().replace("Z", "000Z"),
        );
    });

    it("Should refuse an access token Steam did not issue with the documented bad request", async () => {
        const http = new CsgTradeTrackingHttpFakeAdapter(new ClockFakeAdapter(), {
            rejectedTokens: [INVALID_ACCESS_TOKEN],
        });

        const error = await rejectionOf(http.updateAccessToken({ access_token: INVALID_ACCESS_TOKEN }));

        expect(error).toMatchObject({
            httpStatus: HttpStatus.BAD_REQUEST,
            message: updateAccessTokenInvalid.message,
        });
    });

    it("Should refuse a missing access token with the documented validation error", async () => {
        const error = await rejectionOf(trackingHttp().updateAccessToken({ access_token: EMPTY_TOKEN }));

        expect(error).toMatchObject({
            httpStatus: HttpStatus.UNPROCESSABLE_ENTITY,
            message: updateAccessTokenMissing.message,
        });
    });

    it("Should keep the previous token after a refused update", async () => {
        const http = trackingHttp(automationStatus(NO_TOKEN).data);

        await rejectionOf(http.updateAccessToken({ access_token: EMPTY_TOKEN }));

        expect((await http.getAutomationStatus()).data.has_access_token).toBe(false);
    });

    it("Should check the pending trades while tracking is active", async () => {
        const response = await trackingHttp().checkAutomationTrades();

        expectTypeOf(response).toEqualTypeOf<CheckAutomationTrades.Response>();
        expect(response).toEqual(checkTradesSuccess);
    });

    it("Should refuse to check trades without a token with the documented bad request", async () => {
        const error = await rejectionOf(trackingHttp(automationStatus(NO_TOKEN).data).checkAutomationTrades());

        expect(error).toMatchObject({
            httpStatus: HttpStatus.BAD_REQUEST,
            message: checkTradesAutomationDisabled.message,
        });
    });

    it("Should give a copy of the status a caller cannot change", async () => {
        const http = trackingHttp();
        const first = await http.getAutomationStatus();
        first.data.has_access_token = false;

        const second = await http.getAutomationStatus();

        expect(second.data.has_access_token).toBe(true);
    });
});
