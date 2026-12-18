import type { paths } from "@/shared/api/bot-api";

type ListTradeRecords = paths["/trade-records"]["get"];

export type MockTradeRecordsPage = ListTradeRecords["responses"][200]["content"]["application/json"];

export type MockTradeRecordsQuery = NonNullable<ListTradeRecords["parameters"]["query"]>;

export type MockTradeRecord = MockTradeRecordsPage["items"][number];
