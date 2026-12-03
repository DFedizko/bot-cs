import type { CatalogItemDto, CatalogLookup } from "@/contexts/catalog";
import { ItemType } from "@/contexts/shared-kernel/domain/item-type";
import type {
    CatalogDetailsByName,
    CatalogDetailsDto,
    CatalogDetailsGateway,
} from "../../application/list-wanted-items/catalog-details.gateway";

export class CatalogDetailsGatewayAdapter implements CatalogDetailsGateway {
    static readonly VANILLA_SKIN = "Vanilla";

    constructor(private readonly lookup: CatalogLookup) {}

    async findByNames(names: string[]): Promise<CatalogDetailsByName> {
        const { items } = await this.lookup.findByNames(names);
        return new Map(items.map((item) => [item.marketHashName, this.mapToDetails(item)]));
    }

    private mapToDetails(item: CatalogItemDto): CatalogDetailsDto {
        const { type, imageUrl, rarity, weapon, wear, stattrak, souvenir } = item;
        return { type, imageUrl, rarity, weapon, skin: this.displayedSkin(item), wear, stattrak, souvenir };
    }

    private displayedSkin({ type, skin }: CatalogItemDto): string | null {
        return type === ItemType.SKIN ? (skin ?? CatalogDetailsGatewayAdapter.VANILLA_SKIN) : null;
    }
}
