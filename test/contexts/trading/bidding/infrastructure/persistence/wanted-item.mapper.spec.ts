import { WantedItemMapper } from "@/contexts/trading/bidding/infrastructure/persistence/wanted-item.mapper";
import type { WantedItemRow } from "@/contexts/trading/bidding/infrastructure/persistence/wanted-item.row";
import { InvalidWantedItemRowError } from "@/contexts/trading/bidding/infrastructure/persistence/invalid-wanted-item-row.error";
import { MaxForType } from "@/contexts/trading/bidding/domain/wanted-item/max-for/max-for";
import {
    maxForPercentage,
    maxForValue,
} from "@/contexts/trading/bidding/domain/wanted-item/__builders__/max-for.builder";
import {
    ADDED_AT,
    buildWantedItem,
} from "@/contexts/trading/bidding/domain/wanted-item/__builders__/wanted-item.builder";
import { NonPositiveMaxValueError } from "@/contexts/trading/bidding/domain/wanted-item/errors/non-positive-max-value.error";

const ACCOUNT_ID = 303119;
const ITEM_NAME = "AWP | Asiimov (Field-Tested)";
const PERCENTAGE = "-3.5";
const MAX_VALUE_CENTS = 19400;
const UPDATED_AT = Date.parse("2026-12-09T10:00:00.000Z");

const percentageRow = (overrides: Partial<WantedItemRow> = {}): WantedItemRow => ({
    accountId: ACCOUNT_ID,
    marketHashName: ITEM_NAME,
    maxForType: MaxForType.PERCENTAGE,
    maxForPercentage: PERCENTAGE,
    maxForValueCents: null,
    enabled: true,
    addedAt: ADDED_AT,
    updatedAt: UPDATED_AT,
    ...overrides,
});

const valueRow = (overrides: Partial<WantedItemRow> = {}): WantedItemRow =>
    percentageRow({
        maxForType: MaxForType.VALUE,
        maxForPercentage: null,
        maxForValueCents: MAX_VALUE_CENTS,
        ...overrides,
    });

const asiimov = (maxFor = maxForPercentage(PERCENTAGE)) =>
    buildWantedItem({ accountId: ACCOUNT_ID, name: ITEM_NAME, maxFor });

describe("WantedItemMapper", () => {
    describe("toRow", () => {
        it("Should keep a percentage max as its exact decimal and no value", () => {
            const row = WantedItemMapper.toRow(asiimov(), UPDATED_AT);

            expect(row).toEqual(percentageRow());
        });

        it("Should keep a max value in cents and no percentage", () => {
            const row = WantedItemMapper.toRow(asiimov(maxForValue(MAX_VALUE_CENTS)), UPDATED_AT);

            expect(row).toEqual(valueRow());
        });

        it("Should keep whether the wanted item is enabled", () => {
            const wantedItem = asiimov();
            wantedItem.disable();

            const row = WantedItemMapper.toRow(wantedItem, UPDATED_AT);

            expect(row.enabled).toBe(false);
        });
    });

    describe("toAggregate", () => {
        it("Should rebuild a wanted item with a percentage max", () => {
            const wantedItem = WantedItemMapper.toAggregate(percentageRow({ enabled: false }));

            expect(wantedItem.toPrimitives()).toEqual({
                accountId: ACCOUNT_ID,
                name: ITEM_NAME,
                maxFor: maxForPercentage(PERCENTAGE),
                enabled: false,
                addedAt: ADDED_AT,
            });
        });

        it("Should rebuild a wanted item with a max value", () => {
            const wantedItem = WantedItemMapper.toAggregate(valueRow());

            expect(wantedItem.getMaxFor()).toEqual(maxForValue(MAX_VALUE_CENTS));
        });

        it("Should record no event when rebuilding a wanted item", () => {
            const wantedItem = WantedItemMapper.toAggregate(valueRow());

            expect(wantedItem.pullDomainEvents()).toEqual([]);
        });

        it("Should re-check the wanted item's rules", () => {
            const rebuild = () => WantedItemMapper.toAggregate(valueRow({ maxForValueCents: 0 }));

            expect(rebuild).toThrow(NonPositiveMaxValueError);
        });

        it("Should reject a row without the max of its type", () => {
            const rebuild = () => WantedItemMapper.toAggregate(percentageRow({ maxForPercentage: null }));

            expect(rebuild).toThrow(InvalidWantedItemRowError);
        });
    });
});
