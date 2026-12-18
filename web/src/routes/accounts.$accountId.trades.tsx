import { createFileRoute, stripSearchParams } from "@tanstack/react-router";
import type { SearchSchemaInput } from "@tanstack/react-router";
import { DEFAULT_TRADES_SEARCH, validateTradesSearch } from "@/features/trades";
import type { RawTradesSearch } from "@/features/trades";
import { TradesPage } from "@/pages/trades.page";

export const Route = createFileRoute("/accounts/$accountId/trades")({
    validateSearch: (search: RawTradesSearch & SearchSchemaInput) => validateTradesSearch(search),
    search: { middlewares: [stripSearchParams(DEFAULT_TRADES_SEARCH)] },
    component: TradesPage,
});
