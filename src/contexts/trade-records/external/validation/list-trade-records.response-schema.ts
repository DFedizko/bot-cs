import { paginatedSchema } from "@/packages/external/validation/paginated.schema";
import { TRADE_RECORDS_PAGE } from "../../infrastructure/docs/trade-records-page.example";
import { tradeRecordSchema } from "./trade-record.response-schema";

export const listTradeRecordsResponseSchema = paginatedSchema(tradeRecordSchema, TRADE_RECORDS_PAGE);
