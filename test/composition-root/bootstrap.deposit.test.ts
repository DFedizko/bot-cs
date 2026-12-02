import type { Container } from "inversify";
import { Bootstrap } from "@/composition-root/bootstrap";
import { testContainer } from "@/__builders__/test-container.builder";
import { HTTP_SERVER, LOGGER } from "@/packages/external/di/packages.identifiers";
import { SOCKET_METADATA } from "@/contexts/trading/shared/external/di/trading-shared.identifiers";
import { DEPOSITS_STARTUP_CONTROLLER } from "@/contexts/trading/deposit/external/di/deposit.identifiers";

let container: Container;

describe("Bootstrap deposits", () => {
    beforeEach(() => {
        container = testContainer();
        jest.spyOn(container.get(LOGGER), "log").mockImplementation(() => {});
    });

    afterEach(async () => {
        await container.get(HTTP_SERVER).close();
    });

    it("Should resume the account's deposits at startup", async () => {
        const resumeSpy = jest
            .spyOn(await container.getAsync(DEPOSITS_STARTUP_CONTROLLER), "resume")
            .mockResolvedValue();
        const { user } = await container.getAsync(SOCKET_METADATA);

        await new Bootstrap(container).run();

        expect(resumeSpy).toHaveBeenCalledWith(user.id);
    });
});
