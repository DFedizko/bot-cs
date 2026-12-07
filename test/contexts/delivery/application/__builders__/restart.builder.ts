import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { LOGGER } from "@/packages/external/di/packages.identifiers";
import { CLOCK, CSG_DELIVERY_HTTP, STEAM_SESSIONS } from "@/contexts/delivery/external/di/delivery.identifiers";

export const restartOf = (crashed: Container): Container => {
    const restarted = testContainer();
    restarted.rebind(STEAM_SESSIONS).toConstantValue(crashed.get(STEAM_SESSIONS));
    restarted.rebind(CSG_DELIVERY_HTTP).toConstantValue(crashed.get(CSG_DELIVERY_HTTP));
    restarted.rebind(CLOCK).toConstantValue(crashed.get(CLOCK));
    jest.spyOn(restarted.get(LOGGER), "log").mockImplementation(() => {});
    jest.spyOn(restarted.get(LOGGER), "error").mockImplementation(() => {});
    return restarted;
};
