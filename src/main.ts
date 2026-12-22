import { EnvZodAdapter } from "./packages/external/environment/env.zod-adapter";
import { RootContainer } from "./composition-root/root-container";
import { Bootstrap } from "./composition-root/bootstrap";

const EXIT_CODE_BY_SIGNAL = { SIGINT: 130, SIGTERM: 143 } as const;

const env = new EnvZodAdapter().load();
const bootstrap = new Bootstrap(new RootContainer(env));

const stopOn = (signal: string, exitCode: number): void => {
    process.once(signal, () => void bootstrap.stop(signal).finally(() => process.exit(exitCode)));
};

Object.entries(EXIT_CODE_BY_SIGNAL).forEach(([signal, exitCode]) => stopOn(signal, exitCode));

await bootstrap.run();
