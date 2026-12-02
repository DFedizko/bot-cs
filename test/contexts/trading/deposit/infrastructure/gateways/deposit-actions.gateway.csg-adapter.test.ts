import type { Container } from "inversify";
import { CSG_DEPOSIT_HTTP, DEPOSIT_ACTIONS_GATEWAY } from "@/contexts/trading/deposit/external/di/deposit.identifiers";
import { CsgRefusedError } from "@/contexts/trading/deposit/application/csg-refused.error";
import { CsgUnavailableError } from "@/contexts/trading/deposit/application/csg-unavailable.error";
import { depositTestContainer } from "../../__builders__/deposit-test-container.builder";
import { DEPOSIT_ID } from "../../external/http/csgoempire/__mocks__/active-trades.mock";
import { DEPOSITABLE_ITEM_ID } from "../../external/http/csgoempire/__mocks__/inventory.mock";
import { DEPOSIT_COIN_VALUE } from "../../external/http/csgoempire/__mocks__/deposit-writes.mock";

const NEW_PRICE = 600;
const UNKNOWN_DEPOSIT_ID = 1;

let container: Container;

describe("DepositActionsGatewayCsgAdapter", () => {
    beforeEach(() => {
        container = depositTestContainer();
    });

    it("Should deposit the items by their CSGOEmpire item id at their coin value", async () => {
        const createSpy = jest.spyOn(container.get(CSG_DEPOSIT_HTTP), "createDeposit");

        await container
            .get(DEPOSIT_ACTIONS_GATEWAY)
            .deposit([{ itemId: DEPOSITABLE_ITEM_ID, coinValue: DEPOSIT_COIN_VALUE }]);

        expect(createSpy).toHaveBeenCalledWith({
            items: [{ id: DEPOSITABLE_ITEM_ID, coin_value: DEPOSIT_COIN_VALUE }],
        });
    });

    it("Should update the deposit's price", async () => {
        const updateSpy = jest.spyOn(container.get(CSG_DEPOSIT_HTTP), "updatePrice");

        await container.get(DEPOSIT_ACTIONS_GATEWAY).updatePrice(DEPOSIT_ID, NEW_PRICE);

        expect(updateSpy).toHaveBeenCalledWith({ depositIdOrAssetId: DEPOSIT_ID, coin_value: NEW_PRICE });
    });

    it("Should cancel the deposit", async () => {
        const cancelSpy = jest.spyOn(container.get(CSG_DEPOSIT_HTTP), "cancelDeposit");

        await container.get(DEPOSIT_ACTIONS_GATEWAY).cancel(DEPOSIT_ID);

        expect(cancelSpy).toHaveBeenCalledWith({ deposit_id: DEPOSIT_ID });
    });

    it("Should sell the auction now", async () => {
        const sellSpy = jest.spyOn(container.get(CSG_DEPOSIT_HTTP), "sellNow").mockResolvedValue({
            success: true,
            auction_data: {
                id: DEPOSIT_ID,
                app_id: 730,
                auction_highest_bid: 1,
                auction_highest_bidder: 1,
                auction_number_of_bids: 1,
                auction_ends_at: 1,
            },
        });

        await container.get(DEPOSIT_ACTIONS_GATEWAY).sellNow(DEPOSIT_ID);

        expect(sellSpy).toHaveBeenCalledWith({ deposit_id: DEPOSIT_ID });
    });

    it("Should mark the deposit as sent", async () => {
        const markSpy = jest.spyOn(container.get(CSG_DEPOSIT_HTTP), "markAsSent");

        await container.get(DEPOSIT_ACTIONS_GATEWAY).markAsSent(DEPOSIT_ID);

        expect(markSpy).toHaveBeenCalledWith({ deposit_id: DEPOSIT_ID });
    });

    it("Should turn CSGOEmpire's bad request into a refusal", async () => {
        const cancelling = container.get(DEPOSIT_ACTIONS_GATEWAY).cancel(UNKNOWN_DEPOSIT_ID);

        await expect(cancelling).rejects.toBeInstanceOf(CsgRefusedError);
    });

    it("Should report CSGOEmpire as unavailable when it rate limits", async () => {
        container = depositTestContainer({ failure: "rate-limited" });

        const cancelling = container.get(DEPOSIT_ACTIONS_GATEWAY).cancel(DEPOSIT_ID);

        await expect(cancelling).rejects.toBeInstanceOf(CsgUnavailableError);
    });

    it("Should report CSGOEmpire as unavailable when it fails", async () => {
        container = depositTestContainer({ failure: "server-error" });

        const marking = container.get(DEPOSIT_ACTIONS_GATEWAY).markAsSent(DEPOSIT_ID);

        await expect(marking).rejects.toBeInstanceOf(CsgUnavailableError);
    });
});
