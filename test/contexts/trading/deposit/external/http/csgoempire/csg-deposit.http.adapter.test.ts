import type { Container } from "inversify";
import { CSGOEMPIRE_HTTP_CLIENT } from "@/contexts/trading/shared/external/di/trading-shared.identifiers";
import { CSG_DEPOSIT_HTTP } from "@/contexts/trading/deposit/external/di/deposit.identifiers";
import { depositContainer } from "../../di/__builders__/deposit-container.builder";
import { activeTrades, DEPOSIT_ID } from "./__mocks__/active-trades.mock";
import { inventory } from "./__mocks__/inventory.mock";
import {
    cancelDepositSuccess,
    createDepositRequest,
    createDepositSuccess,
    depositStatusCompleted,
    markSentSuccess,
    sellNowSuccess,
    TRACKING_CODE,
    updatePriceSuccess,
} from "./__mocks__/deposit-writes.mock";

const NEW_PRICE = 600;

let container: Container;

describe("CsgDepositHttpAdapter", () => {
    beforeEach(() => {
        container = depositContainer("production");
    });

    it("Should post the deposit with its items to the documented path", async () => {
        const postSpy = jest
            .spyOn(container.get(CSGOEMPIRE_HTTP_CLIENT), "post")
            .mockResolvedValue(createDepositSuccess);

        await container.get(CSG_DEPOSIT_HTTP).createDeposit(createDepositRequest);

        expect(postSpy).toHaveBeenCalledWith("/trading/deposit", { body: createDepositRequest });
    });

    it("Should get the deposit status from the documented path", async () => {
        const getSpy = jest
            .spyOn(container.get(CSGOEMPIRE_HTTP_CLIENT), "get")
            .mockResolvedValue(depositStatusCompleted);

        await container.get(CSG_DEPOSIT_HTTP).getDepositStatus({ trackingCode: TRACKING_CODE });

        expect(getSpy).toHaveBeenCalledWith(`/trading/deposit/status/${TRACKING_CODE}`);
    });

    it("Should patch the price to the documented path", async () => {
        const patchSpy = jest
            .spyOn(container.get(CSGOEMPIRE_HTTP_CLIENT), "patch")
            .mockResolvedValue(updatePriceSuccess);

        await container.get(CSG_DEPOSIT_HTTP).updatePrice({ depositIdOrAssetId: DEPOSIT_ID, coin_value: NEW_PRICE });

        expect(patchSpy).toHaveBeenCalledWith(`/trading/deposit/${DEPOSIT_ID}`, { body: { coin_value: NEW_PRICE } });
    });

    it("Should post the cancel to the documented path", async () => {
        const postSpy = jest
            .spyOn(container.get(CSGOEMPIRE_HTTP_CLIENT), "post")
            .mockResolvedValue(cancelDepositSuccess);

        await container.get(CSG_DEPOSIT_HTTP).cancelDeposit({ deposit_id: DEPOSIT_ID });

        expect(postSpy).toHaveBeenCalledWith(`/trading/deposit/${DEPOSIT_ID}/cancel`);
    });

    it("Should post sell now to the documented path", async () => {
        const postSpy = jest.spyOn(container.get(CSGOEMPIRE_HTTP_CLIENT), "post").mockResolvedValue(sellNowSuccess);

        await container.get(CSG_DEPOSIT_HTTP).sellNow({ deposit_id: DEPOSIT_ID });

        expect(postSpy).toHaveBeenCalledWith(`/trading/deposit/${DEPOSIT_ID}/sell`);
    });

    it("Should post mark as sent to the documented path", async () => {
        const postSpy = jest.spyOn(container.get(CSGOEMPIRE_HTTP_CLIENT), "post").mockResolvedValue(markSentSuccess);

        await container.get(CSG_DEPOSIT_HTTP).markAsSent({ deposit_id: DEPOSIT_ID });

        expect(postSpy).toHaveBeenCalledWith(`/trading/deposit/${DEPOSIT_ID}/sent`);
    });

    it("Should get the active trades from the documented path", async () => {
        const getSpy = jest.spyOn(container.get(CSGOEMPIRE_HTTP_CLIENT), "get").mockResolvedValue(activeTrades());

        await container.get(CSG_DEPOSIT_HTTP).getActiveTrades();

        expect(getSpy).toHaveBeenCalledWith("/trading/user/trades");
    });

    it("Should get the deposit's trade from the documented path", async () => {
        const getSpy = jest.spyOn(container.get(CSGOEMPIRE_HTTP_CLIENT), "get").mockResolvedValue({});

        await container.get(CSG_DEPOSIT_HTTP).getTrade({ depositId: DEPOSIT_ID, type: "deposit" });

        expect(getSpy).toHaveBeenCalledWith(`/trading/user/trade/${DEPOSIT_ID}/deposit`);
    });

    it("Should get the inventory from the documented path", async () => {
        const getSpy = jest.spyOn(container.get(CSGOEMPIRE_HTTP_CLIENT), "get").mockResolvedValue(inventory());

        await container.get(CSG_DEPOSIT_HTTP).getInventory();

        expect(getSpy).toHaveBeenCalledWith("/trading/user/inventory");
    });
});
