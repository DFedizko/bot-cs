import { useQuery } from "@tanstack/react-query";
import type { Query } from "@tanstack/react-query";
import type { Currency } from "@/shared/model/currency/currency";
import type { TradesPage } from "../../model/trades-page";
import type { TradesQuery } from "../../model/trades-query";
import type { TradesService } from "../ports/trades.service";
import { tradesKey } from "./trades-key";

const ACCOUNT_KEY_INDEX = 1;

const keepSameAccountPage =
    (accountId: string) => (previous: TradesPage | undefined, previousQuery: Query<TradesPage> | undefined) =>
        previousQuery?.queryKey[ACCOUNT_KEY_INDEX] === accountId ? previous : undefined;

export function useTradesQuery(service: TradesService, accountId: string, query: TradesQuery, currency: Currency) {
    return useQuery({
        queryKey: [...tradesKey(accountId), currency, query],
        queryFn: () => service.list(accountId, query, currency),
        placeholderData: keepSameAccountPage(accountId),
    });
}
