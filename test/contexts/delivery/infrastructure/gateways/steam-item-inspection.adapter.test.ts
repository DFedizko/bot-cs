import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import type { SteamAssetProperty } from "@/contexts/delivery/infrastructure/steam/steam-asset-property";
import { ITEM_INSPECTION } from "@/contexts/delivery/external/di/delivery.identifiers";
import { ACCOUNT_ID } from "@/contexts/delivery/domain/__builders__/delivery.builder";
import { inspectedItem, steamProperties } from "@/contexts/delivery/__builders__/steam-asset-properties.builder";
import { givenDelivery, steamSession } from "../../application/__builders__/delivery-scenario.builder";

const FIRST_OFFER = "9000000021";
const SECOND_OFFER = "9000000022";
const RATE_LIMITED = new Error("HTTP error 429");
const nextTurn = (): Promise<void> => new Promise((resolve) => void setImmediate(resolve));

let container: Container;

describe("SteamItemInspectionAdapter", () => {
    beforeEach(async () => {
        container = testContainer();
        await givenDelivery(container);
    });

    it("Should wait for an account's reading to end before starting the next one", async () => {
        const first = Promise.withResolvers<SteamAssetProperty[]>();
        const readSpy = jest.spyOn(steamSession(container), "readReceivedProperties").mockReturnValue(first.promise);
        const items = container.get(ITEM_INSPECTION);

        const readings = [items.inspect(ACCOUNT_ID, FIRST_OFFER), items.inspect(ACCOUNT_ID, SECOND_OFFER)];
        await nextTurn();
        const startedAtOnce = readSpy.mock.calls.length;
        first.resolve(steamProperties());
        await Promise.all(readings);

        expect({ startedAtOnce, started: readSpy.mock.calls.length }).toEqual({ startedAtOnce: 1, started: 2 });
    });

    it("Should still read the next item after a failed reading", async () => {
        jest.spyOn(steamSession(container), "readReceivedProperties")
            .mockRejectedValueOnce(RATE_LIMITED)
            .mockResolvedValueOnce(steamProperties());
        const items = container.get(ITEM_INSPECTION);
        await items.inspect(ACCOUNT_ID, FIRST_OFFER).catch(() => undefined);

        const inspection = await items.inspect(ACCOUNT_ID, SECOND_OFFER);

        expect(inspection).toEqual(inspectedItem());
    });
});
