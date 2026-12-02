import type { Container } from "inversify";
import { testContainer } from "../../../../__builders__/test-container.builder";
import { CLOCK } from "@/packages/external/di/packages.identifiers";
import { ClockFakeAdapter } from "../../../../packages/external/clock/clock.fake-adapter";
import { CSG_DEPOSIT_HTTP, CSG_DEPOSIT_WS_CLIENT } from "@/contexts/trading/deposit/external/di/deposit.identifiers";
import {
    CsgDepositHttpFakeAdapter,
    type CsgDepositScenario,
} from "../external/http/csgoempire/csg-deposit.http.fake-adapter";
import { CsgDepositWsClientFakeAdapter } from "../external/ws/csgoempire/csg-deposit.ws-client.fake-adapter";

export const depositTestContainer = (
    scenario: CsgDepositScenario = {},
    nodeEnv: AppEnv["NODE_ENV"] = "production",
): Container => {
    const container = testContainer(nodeEnv);
    container.rebind(CSG_DEPOSIT_WS_CLIENT).toConstantValue(new CsgDepositWsClientFakeAdapter());
    container.rebind(CSG_DEPOSIT_HTTP).toConstantValue(new CsgDepositHttpFakeAdapter(scenario));
    container.rebind(CLOCK).toConstantValue(new ClockFakeAdapter());
    return container;
};
