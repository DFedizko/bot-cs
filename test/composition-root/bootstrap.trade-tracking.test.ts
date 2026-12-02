import type { Container } from "inversify";
import { Bootstrap } from "@/composition-root/bootstrap";
import { testContainer } from "@/__builders__/test-container.builder";
import { HTTP_SERVER, LOGGER } from "@/packages/external/di/packages.identifiers";
import { TRACKING_STARTUP } from "@/contexts/delivery/external/di/delivery.identifiers";
import { getSktMetafakeResponse } from "@/contexts/trading/shared/external/csgoempire/http/socket-metadata.http.fake-adapter";

const DRY_RUN_ENV = "development";

let container: Container;

describe("Bootstrap trade tracking", () => {
    beforeEach(() => {
        container = testContainer(DRY_RUN_ENV);
        jest.spyOn(container.get(LOGGER), "log").mockImplementation(() => {});
    });

    afterEach(async () => {
        await container.get(HTTP_SERVER).close();
    });

    it("Should start renewing the trade tracking of the csgoempire account", async () => {
        const startSpy = jest.spyOn(await container.getAsync(TRACKING_STARTUP), "start").mockResolvedValue();

        await new Bootstrap(container).run();

        expect(startSpy).toHaveBeenCalledWith(getSktMetafakeResponse.user.id);
    });

    it("Should not wait for the Steam login of the renewal to finish starting", async () => {
        const neverEnds = new Promise<void>(() => {});
        jest.spyOn(await container.getAsync(TRACKING_STARTUP), "start").mockReturnValue(neverEnds);

        const run = new Bootstrap(container).run();

        await expect(run).resolves.toBeUndefined();
    });
});
