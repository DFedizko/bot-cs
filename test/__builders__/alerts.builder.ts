import type { Container } from "inversify";
import type { LogEntry } from "@/packages/infrastructure/logger/logger.in-memory";
import { logged } from "./logged.builder";

export const alertsOf = (container: Container, alert: string): LogEntry[] =>
    logged(container).entries.filter((entry) => entry.fields.alert === alert);
