import type { Container } from "inversify";
import { CSGOEMPIRE_HTTP_CLIENT } from "@/contexts/trading/shared/external/di/trading-shared.identifiers";
import { CSG_TRADE_TRACKING_HTTP } from "@/contexts/delivery/external/di/delivery.identifiers";
import { deliveryContainer } from "../../di/__builders__/delivery-container.builder";
import {
    automationStatus,
    checkTradesSuccess,
    updateAccessTokenRequest,
    updateAccessTokenSuccess,
} from "./__mocks__/trade-tracking.mock";

let container: Container;

describe("CsgTradeTrackingHttpAdapter", () => {
    beforeEach(() => {
        container = deliveryContainer("production");
    });

    it("Should put the access token in the documented body and path", async () => {
        const putSpy = jest
            .spyOn(container.get(CSGOEMPIRE_HTTP_CLIENT), "put")
            .mockResolvedValue(updateAccessTokenSuccess);

        await container.get(CSG_TRADE_TRACKING_HTTP).updateAccessToken(updateAccessTokenRequest);

        expect(putSpy).toHaveBeenCalledWith("/trading/automation/access-token", { body: updateAccessTokenRequest });
    });

    it("Should get the automation status from the documented path", async () => {
        const getSpy = jest.spyOn(container.get(CSGOEMPIRE_HTTP_CLIENT), "get").mockResolvedValue(automationStatus());

        await container.get(CSG_TRADE_TRACKING_HTTP).getAutomationStatus();

        expect(getSpy).toHaveBeenCalledWith("/trading/automation/status");
    });

    it("Should post the trades check to the documented path", async () => {
        const postSpy = jest.spyOn(container.get(CSGOEMPIRE_HTTP_CLIENT), "post").mockResolvedValue(checkTradesSuccess);

        await container.get(CSG_TRADE_TRACKING_HTTP).checkAutomationTrades();

        expect(postSpy).toHaveBeenCalledWith("/trading/automation/check-trades");
    });
});
