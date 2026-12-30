import type { LogCorrelation } from "@/packages/infrastructure/command-bus/command-bus.log-context-decorator";

export const LOG_CORRELATION: LogCorrelation = {
    accountId: "accountId",
    auctionId: "depositId",
    itemId: "depositId",
    depositId: "depositId",
    invoiceId: "invoiceId",
    tradeId: "tradeId",
    tradeOfferId: "tradeOfferId",
    offerId: "tradeOfferId",
    tradeRecordId: "tradeRecordId",
};
