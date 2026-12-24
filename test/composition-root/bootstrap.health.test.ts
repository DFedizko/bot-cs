import type { Container } from "inversify";
import { Bootstrap } from "@/composition-root/bootstrap";
import { testContainer } from "@/__builders__/test-container.builder";
import { HTTP_SERVER } from "@/packages/external/di/packages.identifiers";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { DEPOSITS_STARTUP_CONTROLLER } from "@/contexts/trading/deposit/external/di/deposit.identifiers";

const readHealth = async (): Promise<number> =>
    (await fetch(`http://localhost:${container.get(HTTP_SERVER).port()}/health`)).status;

let container: Container;

describe("Bootstrap health", () => {
    beforeEach(() => {
        container = testContainer();
    });

    afterEach(async () => {
        await container.get(HTTP_SERVER).close();
    });

    it("Should answer that it is unavailable while the bot is still starting", async () => {
        const statuses: number[] = [];
        jest.spyOn(await container.getAsync(DEPOSITS_STARTUP_CONTROLLER), "resume").mockImplementation(async () => {
            statuses.push(await readHealth());
        });

        await new Bootstrap(container).run();

        expect(statuses).toEqual([HttpStatus.SERVICE_UNAVAILABLE]);
    });

    it("Should answer that it is healthy once the bot started", async () => {
        await new Bootstrap(container).run();

        const status = await readHealth();

        expect(status).toBe(HttpStatus.OK);
    });
});
