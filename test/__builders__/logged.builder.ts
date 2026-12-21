import type { Container } from "inversify";
import { LOGGER } from "@/packages/external/di/packages.identifiers";
import type { LoggerInMemory } from "@/packages/infrastructure/logger/logger.in-memory";

export const logged = (container: Container): LoggerInMemory => container.get(LOGGER) as LoggerInMemory;
