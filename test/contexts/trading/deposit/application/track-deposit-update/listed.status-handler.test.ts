import type { Container } from "inversify";
import { ASYNC_EVENT_BUS } from "@/packages/external/di/packages.identifiers";
import { LISTED_STATUS_HANDLER } from "@/contexts/trading/deposit/external/di/deposit.identifiers";
import { ItemDepositedEvent } from "@/contexts/shared-kernel/events/item-deposited.event";
import { depositTestContainer } from "../../__builders__/deposit-test-container.builder";
import { DEPOSITOR_ACCOUNT_ID } from "../../external/ws/csgoempire/csg-deposit.ws-client.fake-adapter";
import {
    DEPOSIT_ASSET_ID,
    DEPOSIT_ID,
    DEPOSIT_MARKET_NAME,
    DEPOSIT_RECOMMENDED_CENTS,
    DEPOSIT_VALUE,
} from "../../external/http/csgoempire/__mocks__/active-trades.mock";
import { REPORTED_AT, statusChange } from "./__mocks__/deposit-status-change.mock";

const listedChange = (overrides = {}) =>
    statusChange({
        status: 2,
        statusMessage: "Processing",
        assetId: String(DEPOSIT_ASSET_ID),
        marketName: DEPOSIT_MARKET_NAME,
        ...overrides,
    });

let container: Container;

describe("ListedStatusHandler", () => {
    beforeEach(() => {
        container = depositTestContainer();
    });

    it("Should announce the item deposited for sale, at its listed price", async () => {
        const publishSpy = jest.spyOn(container.get(ASYNC_EVENT_BUS), "publish").mockResolvedValue();

        await container.get(LISTED_STATUS_HANDLER).handle(listedChange());

        expect(publishSpy).toHaveBeenCalledWith([
            expect.objectContaining({
                name: ItemDepositedEvent.EVENT_NAME,
                payload: {
                    accountId: DEPOSITOR_ACCOUNT_ID,
                    depositId: DEPOSIT_ID,
                    assetId: String(DEPOSIT_ASSET_ID),
                    marketHashName: DEPOSIT_MARKET_NAME,
                    priceCents: DEPOSIT_VALUE,
                    recommendedCents: DEPOSIT_RECOMMENDED_CENTS,
                    reportedAt: REPORTED_AT,
                },
            }),
        ]);
    });

    it("Should announce the item without a recommended price when CSGOEmpire's is unknown", async () => {
        const publishSpy = jest.spyOn(container.get(ASYNC_EVENT_BUS), "publish").mockResolvedValue();

        await container.get(LISTED_STATUS_HANDLER).handle(listedChange({ recommendedCents: null }));

        expect(publishSpy).toHaveBeenCalledWith([
            expect.objectContaining({ payload: expect.objectContaining({ recommendedCents: null }) }),
        ]);
    });

    it("Should announce nothing when CSGOEmpire left out the item or its price", async () => {
        const publishSpy = jest.spyOn(container.get(ASYNC_EVENT_BUS), "publish").mockResolvedValue();

        await container.get(LISTED_STATUS_HANDLER).handle(listedChange({ assetId: undefined, coinValue: undefined }));

        expect(publishSpy).not.toHaveBeenCalled();
    });
});
