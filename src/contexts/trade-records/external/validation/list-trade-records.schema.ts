import type z from "zod";
import { queryOptionsSchema } from "@/packages/external/validation/query-options.schema";
import {
    DEFAULT_TRADE_RECORDS_SORT,
    TRADE_RECORDS_SORT_FIELDS,
} from "../../application/list-trade-records/list-trade-records.query";
import type { ListTradeRecordsInput } from "../../infrastructure/controllers/list-trade-records.http-controller";
import {
    accountFilterField,
    includeReturnsField,
    marketNameFilterField,
    originFilterField,
    searchFilterField,
    showInCurrencyField,
    statusFilterField,
} from "./trade-record.fields";

export const listTradeRecordsSchema = queryOptionsSchema(
    { include: includeReturnsField, currency: showInCurrencyField },
    {
        sort: { fields: TRADE_RECORDS_SORT_FIELDS, default: DEFAULT_TRADE_RECORDS_SORT },
        filters: {
            status: statusFilterField,
            accountId: accountFilterField,
            marketHashName: marketNameFilterField,
            search: searchFilterField,
            origin: originFilterField,
        },
    },
) satisfies z.ZodType<ListTradeRecordsInput>;
