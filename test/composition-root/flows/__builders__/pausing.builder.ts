import { ACCOUNT_ID } from "@/contexts/delivery/domain/__builders__/delivery.builder";
import { ReadBiddingPauseQuery } from "@/contexts/trading/bidding/application/read-bidding-pause/read-bidding-pause.query";
import { ToggleBiddingCommand } from "@/contexts/trading/bidding/application/toggle-bidding/toggle-bidding.command";
import { QUERY_BUS } from "@/packages/external/di/packages.identifiers";
import type { LiveWorld } from "./live-world.builder";

export const pauseBidding = (world: LiveWorld): Promise<void> =>
    world.dispatch(new ToggleBiddingCommand({ accountId: ACCOUNT_ID, paused: true }));

export const resumeBidding = (world: LiveWorld): Promise<void> =>
    world.dispatch(new ToggleBiddingCommand({ accountId: ACCOUNT_ID, paused: false }));

export const readPause = async (world: LiveWorld) =>
    (await world.bot.getAsync(QUERY_BUS)).ask(new ReadBiddingPauseQuery(ACCOUNT_ID));
