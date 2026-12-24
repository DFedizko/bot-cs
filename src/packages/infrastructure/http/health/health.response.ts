export enum HealthStatus {
    STARTING = "starting",
    READY = "ready",
}

export type HealthResponse = {
    status: HealthStatus;
};
