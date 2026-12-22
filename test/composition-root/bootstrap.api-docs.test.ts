import type { Container } from "inversify";
import { Bootstrap } from "@/composition-root/bootstrap";
import { testContainer } from "@/__builders__/test-container.builder";
import { logged } from "@/__builders__/logged.builder";
import { APP_LOG_EVENTS } from "@/composition-root/app.log-events";
import { ENV, HTTP_SERVER, LOGGER } from "@/packages/external/di/packages.identifiers";

const DOCS_ENVIRONMENTS: AppEnv["NODE_ENV"][] = ["development", "test"];
const NO_DOCS_ENVIRONMENT = "production";

const docsUrl = (port: number): string => `http://localhost:${port}/docs`;

let container: Container;

describe("Bootstrap api docs", () => {
    afterEach(async () => {
        await container.get(HTTP_SERVER).close();
    });

    describe.each(DOCS_ENVIRONMENTS)("in %s", (nodeEnv) => {
        beforeEach(() => {
            container = testContainer(nodeEnv);
        });

        it("Should log where the api docs are served, on the configured port", async () => {
            await new Bootstrap(container).run();

            expect(logged(container).entriesOf(APP_LOG_EVENTS.DOCS_AVAILABLE)).toEqual([
                {
                    level: "info",
                    event: APP_LOG_EVENTS.DOCS_AVAILABLE,
                    fields: { url: docsUrl(container.get(ENV).HTTP_PORT) },
                },
            ]);
        });

        it("Should log the api docs after the http server listens", async () => {
            const infoSpy = jest.spyOn(container.get(LOGGER), "info");
            const listenSpy = jest.spyOn(container.get(HTTP_SERVER), "listen");

            await new Bootstrap(container).run();

            const docsCall = infoSpy.mock.calls.findIndex(([event]) => event === APP_LOG_EVENTS.DOCS_AVAILABLE);
            expect(listenSpy.mock.invocationCallOrder[0]).toBeLessThan(infoSpy.mock.invocationCallOrder[docsCall]!);
        });
    });

    describe(`in ${NO_DOCS_ENVIRONMENT}`, () => {
        beforeEach(() => {
            container = testContainer(NO_DOCS_ENVIRONMENT);
        });

        it("Should not log api docs it doesn't serve", async () => {
            await new Bootstrap(container).run();

            expect(logged(container).entriesOf(APP_LOG_EVENTS.DOCS_AVAILABLE)).toEqual([]);
        });
    });
});
