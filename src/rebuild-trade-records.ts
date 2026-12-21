import { EnvZodAdapter } from "./packages/external/environment/env.zod-adapter";
import { TradeRecordsRebuildContainer } from "./composition-root/trade-records-rebuild-container";
import { TradeRecordsRebuild } from "./composition-root/trade-records-rebuild";

const rebuilt = await new TradeRecordsRebuild(new TradeRecordsRebuildContainer(new EnvZodAdapter().load())).run();

console.log(`Rebuilt ${rebuilt} trade records from their events`);
