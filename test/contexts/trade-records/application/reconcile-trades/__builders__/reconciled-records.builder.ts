import type { Container } from "inversify";
import { TradeRecord } from "@/contexts/trade-records/domain/trade-record/trade-record";
import { CSG_TRADE_HISTORY_HTTP } from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { Fact } from "@/packages/building-blocks/fact";
import {
    CsgTradeHistoryHttpFakeAdapter,
    type CsgTradeHistoryScenario,
} from "../../../external/http/csgoempire/csg-trade-history.http.fake-adapter";
import {
    MP7_DEPOSIT_ID,
    MP7_LISTED_AT,
    MP7_PURCHASE_ID,
    MP7_RECEIVED_AT,
    MP7_RECOMMENDED_CENTS,
    MP7_WEAR,
} from "../../../external/http/csgoempire/__mocks__/trades.mock";
import {
    ACCOUNT_ID,
    MP7_ASSET_ID,
    MP7_BOUGHT_AT,
    MP7_EXPECTED_PRICE,
    MP7_NAME,
    MP7_PURCHASE_CENTS,
} from "../../../external/http/csgoempire/__mocks__/transactions.mock";

const factOf = (key: string, at: number) => Fact.of({ key, at });

export const withHistory = (container: Container, scenario: CsgTradeHistoryScenario) => {
    const fake = new CsgTradeHistoryHttpFakeAdapter(scenario);
    container.rebind(CSG_TRADE_HISTORY_HTTP).toConstantValue(fake);
    return fake;
};

export const mp7BoughtByBot = (): TradeRecord =>
    TradeRecord.open(
        {
            accountId: ACCOUNT_ID,
            marketHashName: MP7_NAME,
            wearFloat: MP7_WEAR,
            purchaseId: MP7_PURCHASE_ID,
            purchaseCents: MP7_PURCHASE_CENTS,
            recommendedCents: MP7_RECOMMENDED_CENTS,
        },
        factOf(`purchase:${MP7_PURCHASE_ID}:opened`, MP7_BOUGHT_AT),
    );

export const mp7Listed = (): TradeRecord => {
    const record = mp7BoughtByBot();
    record.receive(factOf(`purchase:${MP7_PURCHASE_ID}:received`, MP7_RECEIVED_AT), null);
    record.list(factOf(`deposit:${MP7_DEPOSIT_ID}:listed:${MP7_LISTED_AT}`, MP7_LISTED_AT), {
        depositId: MP7_DEPOSIT_ID,
        assetId: String(MP7_ASSET_ID),
        listedCents: MP7_EXPECTED_PRICE,
    });
    return record;
};
