import type { Container } from "inversify";
import { APP_LOG_EVENTS } from "@/composition-root/app.log-events";
import { Bootstrap } from "@/composition-root/bootstrap";
import { testContainer } from "@/__builders__/test-container.builder";
import { pinoLines } from "@/packages/external/logging/__builders__/pino-lines.builder";
import { TerminalFakeAdapter } from "@/packages/external/terminal/terminal.fake-adapter";
import { ObservabilityProbeFakeAdapter } from "@/packages/external/observability/observability-probe.fake-adapter";
import { NEW_ITEM_CONTROLLER } from "@/contexts/trading/bidding/external/di/bidding.identifiers";
import { ENV, HTTP_SERVER, LOGGER, OBSERVABILITY_PROBE, TERMINAL } from "@/packages/external/di/packages.identifiers";

const DEVELOPMENT = "development";
const PRODUCTION = "production";
const HTTP_PORT = 0;
const LOCAL_SERVER = `http://localhost:${HTTP_PORT}`;
const LOCAL_GRAFANA = "http://localhost:3300";
const SERVER_URL = "https://bot.example.com";
const OBSERVABILITY_URL = "https://logs.example.com";
const URL_MARK = "http://";
const PORT_IN_USE = "the port is in use";
const TERMINAL_CLOSED = "the terminal is closed";

let container: Container;

const start = async (): Promise<string[]> => {
    await new Bootstrap(container).run();
    return (container.get(TERMINAL) as TerminalFakeAdapter).printed;
};

const announced = (...lines: string[]): string[] => [`\n${lines.join("\n")}\n\n`];

const runGrafana = (): void => {
    container.rebind(OBSERVABILITY_PROBE).toConstantValue(new ObservabilityProbeFakeAdapter(true));
};

describe("Bootstrap startup urls", () => {
    afterEach(async () => {
        await container.get(HTTP_SERVER).close();
    });

    describe("in development", () => {
        beforeEach(() => {
            container = testContainer(DEVELOPMENT);
        });

        it("Should print where the server and its docs are", async () => {
            const printed = await start();

            expect(printed).toEqual(
                announced(`Server running at ${LOCAL_SERVER}`, `Docs available at ${LOCAL_SERVER}/docs`),
            );
        });

        it("Should print where the logs can be explored when Grafana answers", async () => {
            runGrafana();

            const printed = await start();

            expect(printed).toEqual(
                announced(
                    `Server running at ${LOCAL_SERVER}`,
                    `Docs available at ${LOCAL_SERVER}/docs`,
                    `Observability available at ${LOCAL_GRAFANA}`,
                ),
            );
        });
    });

    describe("in production", () => {
        beforeEach(() => {
            container = testContainer(PRODUCTION);
        });

        it("Should print the server without the docs it doesn't serve", async () => {
            const printed = await start();

            expect(printed).toEqual(announced(`Server running at ${LOCAL_SERVER}`));
        });

        it("Should print the configured hosts", async () => {
            runGrafana();
            const env = { ...container.get(ENV), SERVER_URL, OBSERVABILITY_URL };
            container.rebind(ENV).toConstantValue(env);

            const printed = await start();

            expect(printed).toEqual(
                announced(`Server running at ${SERVER_URL}`, `Observability available at ${OBSERVABILITY_URL}`),
            );
        });

        it("Should start trading without waiting for the Grafana check", async () => {
            const neverAnswers = { isRunningAt: () => new Promise<boolean>(() => undefined) };
            container.rebind(OBSERVABILITY_PROBE).toConstantValue(neverAnswers);
            const getSpy = jest.spyOn(container, "getAsync");

            await start();

            expect(getSpy).toHaveBeenCalledWith(NEW_ITEM_CONTROLLER);
        });

        it("Should print nothing when the server can't listen", async () => {
            jest.spyOn(container.get(HTTP_SERVER), "listen").mockImplementation(() => {
                throw new Error(PORT_IN_USE);
            });

            await new Bootstrap(container).run().catch(() => undefined);

            expect((container.get(TERMINAL) as TerminalFakeAdapter).printed).toEqual([]);
        });

        it("Should start when the terminal can't be written to", async () => {
            const closed = { print: () => Promise.reject(new Error(TERMINAL_CLOSED)) };
            container.rebind(TERMINAL).toConstantValue(closed);

            const starting = new Bootstrap(container).run();

            await expect(starting).resolves.toBeUndefined();
        });

        it("Should keep the printed lines out of the logs, which stay pure JSON", async () => {
            const { logger, lines } = pinoLines();
            container.rebind(LOGGER).toConstantValue(logger);

            await start();

            const written = JSON.stringify(lines());
            expect([written.includes(APP_LOG_EVENTS.STARTED), written.includes(URL_MARK)]).toEqual([true, false]);
        });
    });
});
