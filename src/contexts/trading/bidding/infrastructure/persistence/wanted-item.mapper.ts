import { WantedItem } from "../../domain/wanted-item/wanted-item";
import { MaxForType, type MaxForPrimitives } from "../../domain/wanted-item/max-for/max-for";
import type { WantedItemRow } from "../daos/wanted-item.row";
import { InvalidWantedItemRowError } from "./invalid-wanted-item-row.error";

type MaxForColumns = Pick<WantedItemRow, "maxForPercentage" | "maxForValueCents">;

export type MaxForRow = MaxForColumns & Pick<WantedItemRow, "marketHashName" | "maxForType">;

export class WantedItemMapper {
    private static readonly NO_MAX_FOR: MaxForColumns = { maxForPercentage: null, maxForValueCents: null };
    private static readonly COLUMNS_OF: { [K in MaxForType]: (value: MaxForPrimitives<K>["value"]) => MaxForColumns } =
        {
            [MaxForType.PERCENTAGE]: (maxForPercentage) => ({ ...WantedItemMapper.NO_MAX_FOR, maxForPercentage }),
            [MaxForType.VALUE]: (maxForValueCents) => ({ ...WantedItemMapper.NO_MAX_FOR, maxForValueCents }),
        };

    static toRow(wantedItem: WantedItem, updatedAt: number): WantedItemRow {
        const { accountId, name, maxFor, enabled, addedAt } = wantedItem.toPrimitives();
        return {
            accountId,
            marketHashName: name,
            maxForType: maxFor.type,
            ...WantedItemMapper.toColumns(maxFor),
            enabled,
            addedAt,
            updatedAt,
        };
    }

    static toAggregate(row: WantedItemRow): WantedItem {
        return WantedItem.fromPrimitives({
            accountId: row.accountId,
            name: row.marketHashName,
            maxFor: WantedItemMapper.toMaxFor(row),
            enabled: row.enabled,
            addedAt: row.addedAt,
        });
    }

    static toMaxFor(row: MaxForRow): MaxForPrimitives {
        if (row.maxForType === MaxForType.PERCENTAGE)
            return { type: MaxForType.PERCENTAGE, value: WantedItemMapper.require(row, row.maxForPercentage) };
        return { type: MaxForType.VALUE, value: WantedItemMapper.require(row, row.maxForValueCents) };
    }

    private static toColumns<K extends MaxForType>({ type, value }: MaxForPrimitives<K>): MaxForColumns {
        const toColumns: (typeof WantedItemMapper.COLUMNS_OF)[K] = WantedItemMapper.COLUMNS_OF[type];
        return toColumns(value);
    }

    private static require<T>(row: MaxForRow, value: T | null): T {
        if (value === null) throw new InvalidWantedItemRowError(row.marketHashName);
        return value;
    }
}
