import type { ContainerModuleLoadOptions } from "inversify";
import type { Logger } from "@/packages/application/logger";
import { COMMAND_HANDLER, LOGGER } from "@/packages/external/di/packages.identifiers";
import type { AccountActivities } from "../../application/account-activities";
import type { ActivityLog } from "../../application/activity-log";
import { ChangeConnectionCommandHandler } from "../../application/change-connection/change-connection.command-handler";
import { ChangePauseCommandHandler } from "../../application/change-pause/change-pause.command-handler";
import { EndAuctionCommandHandler } from "../../application/end-auction/end-auction.command-handler";
import { FollowAuctionCommandHandler } from "../../application/follow-auction/follow-auction.command-handler";
import { NoteCheckedItemsCommandHandler } from "../../application/note-checked-items/note-checked-items.command-handler";
import { RecordBidAnswerCommandHandler } from "../../application/record-bid-answer/record-bid-answer.command-handler";
import { RecordDecisionCommandHandler } from "../../application/record-decision/record-decision.command-handler";
import { RecordPurchaseStepCommandHandler } from "../../application/record-purchase-step/record-purchase-step.command-handler";
import { RecordSaleStepCommandHandler } from "../../application/record-sale-step/record-sale-step.command-handler";
import { RecallTradesCommandHandler } from "../../application/recall-trades/recall-trades.command-handler";
import type { TradeHistory } from "../../application/recall-trades/trade-history";
import { ACCOUNT_ACTIVITIES, ACTIVITY_LOG, TRADE_HISTORY } from "./activity.identifiers";

const ACTIVITY_HANDLERS = [
    ChangeConnectionCommandHandler,
    ChangePauseCommandHandler,
    EndAuctionCommandHandler,
    FollowAuctionCommandHandler,
    NoteCheckedItemsCommandHandler,
    RecordBidAnswerCommandHandler,
    RecordDecisionCommandHandler,
    RecordPurchaseStepCommandHandler,
    RecordSaleStepCommandHandler,
];

export const bindActivityCommands = ({ bind }: ContainerModuleLoadOptions): void => {
    ACTIVITY_HANDLERS.forEach((Handler) =>
        bind(COMMAND_HANDLER)
            .toResolvedValue(
                (activities: AccountActivities, log: ActivityLog) => new Handler(activities, log),
                [ACCOUNT_ACTIVITIES, ACTIVITY_LOG],
            )
            .inSingletonScope(),
    );
    bind(COMMAND_HANDLER)
        .toResolvedValue(
            (activities: AccountActivities, history: TradeHistory, logger: Logger) =>
                new RecallTradesCommandHandler(activities, history, logger),
            [ACCOUNT_ACTIVITIES, TRADE_HISTORY, LOGGER],
        )
        .inSingletonScope();
};
