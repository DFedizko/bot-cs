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
    MP7_REFERENCE_CENTS,
    MP7_REVERSIBLE_AT,
    MP7_WEAR,
} from "../../../external/http/csgoempire/__mocks__/trades.mock";
import {
    ACCOUNT_ID,
    MP7_ASSET_ID,
    MP7_BOUGHT_AT,
    MP7_CREDITED_AT,
    MP7_EXPECTED_PRICE,
    MP7_NAME,
    MP7_PURCHASE_CENTS,
} from "../../../external/http/csgoempire/__mocks__/transactions.mock";
import {
    HANDED_OVER_AT,
    WON_AT,
    WON_CENTS,
    WON_PURCHASE_ID,
} from "../../../external/http/csgoempire/__mocks__/auction-purchases.mock";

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
            purchaseReferenceCents: MP7_REFERENCE_CENTS,
        },
        factOf(`purchase:${MP7_PURCHASE_ID}:opened`, MP7_BOUGHT_AT),
    );

export const mp7Received = (): TradeRecord => {
    const record = mp7BoughtByBot();
    record.receive(factOf(`purchase:${MP7_PURCHASE_ID}:received`, MP7_RECEIVED_AT), null);
    return record;
};

export const mp7Listed = (): TradeRecord => {
    const record = mp7Received();
    record.list(factOf(`deposit:${MP7_DEPOSIT_ID}:listed:${MP7_LISTED_AT}`, MP7_LISTED_AT), {
        depositId: MP7_DEPOSIT_ID,
        assetId: String(MP7_ASSET_ID),
        listedCents: MP7_EXPECTED_PRICE,
        listedReferenceCents: null,
    });
    return record;
};

export const mp7Credited = (): TradeRecord => {
    const record = mp7Listed();
    record.sell(factOf(`deposit:${MP7_DEPOSIT_ID}:sold`, MP7_REVERSIBLE_AT), MP7_EXPECTED_PRICE, null);
    record.startReversalWindow(factOf(`deposit:${MP7_DEPOSIT_ID}:reversible`, MP7_REVERSIBLE_AT), null);
    record.credit(factOf(`deposit:${MP7_DEPOSIT_ID}:credited`, MP7_CREDITED_AT), MP7_EXPECTED_PRICE);
    return record;
};

export const wonOnItsWay = (): TradeRecord => {
    const purchase = {
        accountId: ACCOUNT_ID,
        marketHashName: MP7_NAME,
        wearFloat: MP7_WEAR,
        purchaseId: WON_PURCHASE_ID,
        purchaseCents: WON_CENTS,
        purchaseReferenceCents: null,
    };
    const record = TradeRecord.open(purchase, factOf(`purchase:${WON_PURCHASE_ID}:opened`, WON_AT));
    record.startReceiving(factOf(`purchase:${WON_PURCHASE_ID}:receiving`, WON_AT));
    return record;
};

export const wonByBot = (): TradeRecord => {
    const record = wonOnItsWay();
    record.receive(factOf(`purchase:${WON_PURCHASE_ID}:received`, HANDED_OVER_AT), null);
    return record;
};
