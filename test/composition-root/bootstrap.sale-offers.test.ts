import type { Container } from "inversify";
import { Bootstrap } from "@/composition-root/bootstrap";
import { testContainer } from "@/__builders__/test-container.builder";
import { HTTP_SERVER, LOGGER } from "@/packages/external/di/packages.identifiers";
import { SOCKET_METADATA } from "@/contexts/trading/shared/external/di/trading-shared.identifiers";
import {
    CSG_DELIVERY_WS_CLIENT,
    SALE_OFFERS_STARTUP_CONTROLLER,
} from "@/contexts/delivery/external/di/delivery.identifiers";

const TRADE_STATUS = "trade_status";
const WITHDRAWAL_DEPOSIT_AND_SALE_LISTENERS = 3;

let container: Container;

describe("Bootstrap sale offers", () => {
    beforeEach(() => {
        container = testContainer();
        jest.spyOn(container.get(LOGGER), "log").mockImplementation(() => {});
    });

    afterEach(async () => {
        await container.get(HTTP_SERVER).close();
    });

    it("Should rebuild the following of the account's sale offers at startup", async () => {
        const resumeSpy = jest
            .spyOn(await container.getAsync(SALE_OFFERS_STARTUP_CONTROLLER), "resume")
            .mockResolvedValue();
        const { user } = await container.getAsync(SOCKET_METADATA);

        await new Bootstrap(container).run();

        expect(resumeSpy).toHaveBeenCalledWith(user.id);
    });

    it("Should listen to the trade statuses of our deposits", async () => {
        const wsOnSpy = jest.spyOn(await container.getAsync(CSG_DELIVERY_WS_CLIENT), "on");

        await new Bootstrap(container).run();

        expect(wsOnSpy.mock.calls.filter(([event]) => event === TRADE_STATUS)).toHaveLength(
            WITHDRAWAL_DEPOSIT_AND_SALE_LISTENERS,
        );
    });
});
