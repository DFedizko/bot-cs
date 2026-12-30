import { identifier } from "@/packages/external/di/identifier";
import type { QueryHandler } from "@/packages/building-blocks/query-handler";
import type { Timer } from "@/packages/infrastructure/deferred-command/timer";
import type { ActivityLog } from "../../application/activity-log";
import type { TradeHistory } from "../../application/recall-trades/trade-history";
import type { DetailsCompleter } from "../../application/watch-activity/details-completer";
import type { ActivityFeed } from "../../application/watch-activity/activity-feed";
import type { WatchActivityQuery } from "../../application/watch-activity/watch-activity.query";
import type { WatchActivityResponse } from "../../application/watch-activity/watch-activity.response";
import type { AccountActivitiesInMemory } from "../../infrastructure/log/account-activities.in-memory";
import type { WatchActivityHttpController } from "../../infrastructure/controllers/watch-activity.http-controller";

export const ACTIVITY_LOG = identifier<ActivityLog>("ActivityLog");
export const ACTIVITY_FEED = identifier<ActivityFeed>("ActivityFeed");
export const ACCOUNT_ACTIVITIES = identifier<AccountActivitiesInMemory>("AccountActivities");
export const TRADE_HISTORY = identifier<TradeHistory>("TradeHistory");
export const ACTIVITY_CATALOG_TIMER = identifier<Timer>("ActivityCatalogTimer");
export const ACTIVITY_DETAILS = identifier<DetailsCompleter>("ActivityDetails");
export const WATCH_ACTIVITY_HANDLER =
    identifier<QueryHandler<WatchActivityQuery, WatchActivityResponse>>("WatchActivityHandler");
export const WATCH_ACTIVITY_CONTROLLER = identifier<WatchActivityHttpController>("WatchActivityHttpController");
