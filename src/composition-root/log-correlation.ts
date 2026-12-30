import type { LogCorrelation } from "@/packages/infrastructure/command-bus/command-bus.log-context-decorator";

export const LOG_CORRELATION: LogCorrelation = {
    accountId: "accountId",
    auctionId: "depositId",
    itemId: "depositId",
    depositId: "depositId",
    tradeId: "tradeId",
    tradeOfferId: "tradeOfferId",
    offerId: "tradeOfferId",
    tradeRecordId: "tradeRecordId",
};
