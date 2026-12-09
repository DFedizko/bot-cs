import type { WantedItemDto } from "../../application/list-wanted-items/list-wanted-items.response";
import type { WantedItemEntry } from "./wanted-item-list.row";
import { WantedItemMapper } from "./wanted-item.mapper";

export class WantedItemDtoMapper {
    static toDto({ row, catalog }: WantedItemEntry): WantedItemDto {
        return {
            name: row.marketHashName,
            maxFor: WantedItemMapper.toMaxFor(row),
            enabled: row.enabled,
            addedAt: new Date(row.addedAt).toISOString(),
            catalog: catalog && { ...catalog },
        };
    }
}
