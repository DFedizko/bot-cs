import { Writable } from "node:stream";
import type { Container } from "inversify";
import { LOG_DESTINATION } from "@/packages/external/di/packages.identifiers";

const discardLines = () => new Writable({ write: (_line, _encoding, done) => done() });

export const silentLogs = <T extends Container>(container: T): T => {
    container.rebind(LOG_DESTINATION).toConstantValue(discardLines());
    return container;
};
