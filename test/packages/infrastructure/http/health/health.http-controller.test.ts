import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { HEALTH_CONTROLLER } from "@/packages/external/di/packages.identifiers";
import { HealthStatus } from "@/packages/infrastructure/http/health/health.response";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";

let container: Container;

describe("HealthHttpController", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should answer that the bot is starting until it is ready", async () => {
        const response = await container.get(HEALTH_CONTROLLER).handle();

        expect(response).toEqual({ status: HttpStatus.SERVICE_UNAVAILABLE, body: { status: HealthStatus.STARTING } });
    });

    it("Should answer that the bot is ready once it finished starting", async () => {
        container.get(HEALTH_CONTROLLER).markReady();

        const response = await container.get(HEALTH_CONTROLLER).handle();

        expect(response).toEqual({ status: HttpStatus.OK, body: { status: HealthStatus.READY } });
    });
});
