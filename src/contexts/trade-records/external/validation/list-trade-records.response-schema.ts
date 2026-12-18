import { paginatedSchema } from "@/packages/external/validation/paginated.schema";
import { TRADE_RECORDS_PAGE } from "../../infrastructure/docs/trade-records-page.example";
import { shownCurrencyField } from "./trade-record.fields";
import { tradeRecordListItemSchema } from "./trade-record-list-item.response-schema";

export const listTradeRecordsResponseSchema = paginatedSchema(tradeRecordListItemSchema, TRADE_RECORDS_PAGE).extend({
    currency: shownCurrencyField,
});
