import { identifier } from "@/packages/external/di/identifier";
import type { QueryHandler } from "@/packages/building-blocks/query-handler";
import type { ActivityLog } from "../../application/activity-log";
import type { TradeHistory } from "../../application/watch-activity/trade-history";
import type { WatchActivityQuery } from "../../application/watch-activity/watch-activity.query";
import type { WatchActivityResponse } from "../../application/watch-activity/watch-activity.response";
import type { WatchActivityHttpController } from "../../infrastructure/controllers/watch-activity.http-controller";

export const ACTIVITY_LOG = identifier<ActivityLog>("ActivityLog");
export const TRADE_HISTORY = identifier<TradeHistory>("TradeHistory");
export const WATCH_ACTIVITY_HANDLER =
    identifier<QueryHandler<WatchActivityQuery, WatchActivityResponse>>("WatchActivityHandler");
export const WATCH_ACTIVITY_CONTROLLER = identifier<WatchActivityHttpController>("WatchActivityHttpController");
