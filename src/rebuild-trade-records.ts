import { EnvZodAdapter } from "./packages/external/environment/env.zod-adapter";
import { RootContainer } from "./composition-root/root-container";
import { TradeRecordsRebuild } from "./composition-root/trade-records-rebuild";

const rebuilt = await new TradeRecordsRebuild(new RootContainer(new EnvZodAdapter().load())).run();

console.log(`Rebuilt ${rebuilt} trade records from their events`);
