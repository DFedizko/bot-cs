import { definePort } from "@/shared/lib/define-port";
import type { Currency } from "@/shared/model/currency/currency";
import type { TradesPage } from "../../model/trades-page";
import type { TradesQuery } from "../../model/trades-query";

const TRADES_SERVICE_PORT = "TradesService";

export interface TradesService {
    list: (accountId: string, query: TradesQuery, currency: Currency) => Promise<TradesPage>;
}

export const { Provider: TradesServiceProvider, usePort: useTradesService } =
    definePort<TradesService>(TRADES_SERVICE_PORT);
