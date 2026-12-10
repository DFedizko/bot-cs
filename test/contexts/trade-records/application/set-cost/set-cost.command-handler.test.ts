import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { SET_COST_HANDLER } from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { SetCostCommand } from "@/contexts/trade-records/application/set-cost/set-cost.command";
import { TradeRecordNotFoundError } from "@/contexts/trade-records/application/trade-record-not-found.error";
import { TradeRecord } from "@/contexts/trade-records/domain/trade-record/trade-record";
import { NegativeCentsError } from "@/contexts/trade-records/domain/trade-record/errors/negative-cents.error";
import { UUID } from "@/packages/domain-primitives/uuid";
import {
    ACCOUNT_ID,
    fact,
    LISTED_AT,
    MARKET_HASH_NAME,
} from "../../domain/trade-record/__builders__/trade-record-history.builder";
import { projectionOf, saved } from "../__builders__/saved-trade-record.builder";

const COST_CENTS = 1_200;
const SET_AT = 1_700_000_000_000;
const NEGATIVE_CENTS = -1;
const unknownCostRecord = () =>
    TradeRecord.discover(
        { accountId: ACCOUNT_ID, marketHashName: MARKET_HASH_NAME, wearFloat: null },
        fact("discovered", LISTED_AT),
    );
const setCost = (tradeRecordId: string, purchaseCents = COST_CENTS) =>
    new SetCostCommand({ tradeRecordId, purchaseCents, at: SET_AT });

let container: Container;

describe("SetCostCommandHandler", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should set the purchase cost the trade record did not know", async () => {
        const record = await saved(container, unknownCostRecord());

        await container.get(SET_COST_HANDLER).handle(setCost(record.getId().getValue()));

        const [row] = await projectionOf(container);
        expect(row.purchaseCents).toBe(COST_CENTS);
    });

    it("Should refuse a negative cost", async () => {
        const record = await saved(container, unknownCostRecord());

        await expect(
            container.get(SET_COST_HANDLER).handle(setCost(record.getId().getValue(), NEGATIVE_CENTS)),
        ).rejects.toThrow(NegativeCentsError);
    });

    it("Should refuse a trade record that does not exist", async () => {
        await expect(container.get(SET_COST_HANDLER).handle(setCost(UUID.create().getValue()))).rejects.toThrow(
            TradeRecordNotFoundError,
        );
    });
});
