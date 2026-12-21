import type { Container } from "inversify";
import { Bootstrap } from "@/composition-root/bootstrap";
import { testContainer } from "@/__builders__/test-container.builder";
import { logged } from "@/__builders__/logged.builder";
import { APP_LOG_EVENTS } from "@/composition-root/app.log-events";
import { ENV, HTTP_SERVER } from "@/packages/external/di/packages.identifiers";
import { EVALUATION_TALLY } from "@/contexts/trading/bidding/external/di/bidding.identifiers";
import { getSktMetafakeResponse } from "@/contexts/trading/shared/external/csgoempire/http/socket-metadata.http.fake-adapter";

let container: Container;

describe("Bootstrap logging", () => {
    beforeEach(() => {
        container = testContainer();
    });

    afterEach(async () => {
        await container.get(HTTP_SERVER).close();
    });

    it("Should start summarizing the evaluations", async () => {
        const startSpy = jest.spyOn(container.get(EVALUATION_TALLY), "start");

        await new Bootstrap(container).run();

        expect(startSpy).toHaveBeenCalledTimes(1);
    });

    it("Should log that the bot started, for which account and environment", async () => {
        await new Bootstrap(container).run();

        expect(logged(container).entriesOf(APP_LOG_EVENTS.STARTED)).toEqual([
            {
                level: "info",
                event: APP_LOG_EVENTS.STARTED,
                fields: {
                    accountId: getSktMetafakeResponse.user.id,
                    nodeEnv: container.get(ENV).NODE_ENV,
                    httpPort: container.get(ENV).HTTP_PORT,
                },
            },
        ]);
    });
});
