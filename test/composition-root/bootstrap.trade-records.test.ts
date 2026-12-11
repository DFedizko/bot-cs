import type { Container } from "inversify";
import { Bootstrap } from "@/composition-root/bootstrap";
import { testContainer } from "@/__builders__/test-container.builder";
import { HTTP_SERVER, LOGGER } from "@/packages/external/di/packages.identifiers";
import { SOCKET_METADATA } from "@/contexts/trading/shared/external/di/trading-shared.identifiers";
import { TRADES_RECONCILER } from "@/contexts/trade-records/external/di/trade-records.identifiers";

const DRY_RUN_ENV = "development";

let container: Container;

describe("Bootstrap trade records", () => {
    beforeEach(() => {
        container = testContainer(DRY_RUN_ENV);
        jest.spyOn(container.get(LOGGER), "log").mockImplementation(() => {});
        jest.spyOn(container.get(LOGGER), "error").mockImplementation(() => {});
    });

    afterEach(async () => {
        await container.get(HTTP_SERVER).close();
    });

    it("Should reconcile the trades of the signed-in account at startup", async () => {
        const reconcileSpy = jest.spyOn(await container.getAsync(TRADES_RECONCILER), "reconcile").mockResolvedValue();

        await new Bootstrap(container).run();

        const { user } = await container.getAsync(SOCKET_METADATA);
        expect(reconcileSpy).toHaveBeenCalledWith(user.id);
    });
});
