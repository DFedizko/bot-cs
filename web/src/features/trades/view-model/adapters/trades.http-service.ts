import type { paths } from "@/shared/api/bot-api";
import type { HttpClient } from "@/shared/lib/http/http-client";
import type { Currency } from "@/shared/model/currency/currency";
import type { TradeRecord } from "../../model/trade-record";
import type { TradesPage } from "../../model/trades-page";
import type { TradesQuery } from "../../model/trades-query";
import type { TradesService } from "../ports/trades.service";

type TradeRecordsBody = paths["/trade-records"]["get"]["responses"][200]["content"]["application/json"];
type TradeRecordBody = TradeRecordsBody["items"][number];

export class TradesHttpService implements TradesService {
    static readonly PATH = "/trade-records";
    static readonly INCLUDE = "dailyReturn";

    constructor(private readonly http: HttpClient) {}

    async list(accountId: string, query: TradesQuery, currency: Currency): Promise<TradesPage> {
        const body = await this.http.get<TradeRecordsBody>(TradesHttpService.PATH, {
            query: { ...query, accountId, currency, include: TradesHttpService.INCLUDE },
        });
        const listed = body.currency ?? currency;
        return { ...body, items: body.items.map((item) => this.toTradeRecord(item, listed)) };
    }

    private toTradeRecord(item: TradeRecordBody, currency: Currency): TradeRecord {
        const { id, marketHashName, status, origin, saleCents, profitCents, returnBps, cycleTimeMs } = item;
        return {
            id,
            marketHashName,
            status,
            origin,
            phase: item.phase,
            wearFloat: item.wearFloat,
            patternNumber: item.patternNumber,
            rarePatterns: item.rarePatterns,
            costCents: item.purchaseCents,
            aboveReferenceBps: item.aboveReferenceBps,
            saleCents,
            profitCents,
            returnBps,
            cycleTimeMs,
            dailyReturnPpm: item.dailyReturnPpm ?? null,
            boughtAt: item.boughtAt,
            tradeLockEndsAt: item.tradeLockEndsAt,
            soldAt: item.soldAt,
            catalog: item.catalog,
            currency,
        };
    }
}
