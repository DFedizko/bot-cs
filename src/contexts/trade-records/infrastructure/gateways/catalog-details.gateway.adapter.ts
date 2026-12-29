import type { CatalogItemDto, CatalogLookup } from "@/contexts/catalog";
import type {
    CatalogDetailsByName,
    CatalogDetailsDto,
    CatalogDetailsGateway,
} from "../../application/list-trade-records/catalog-details.gateway";

export class CatalogDetailsGatewayAdapter implements CatalogDetailsGateway {
    constructor(private readonly lookup: CatalogLookup) {}

    async findByNames(names: string[]): Promise<CatalogDetailsByName> {
        const { items } = await this.lookup.findByNames(names);
        return new Map(items.map((item) => [item.marketHashName, this.mapToDetails(item)]));
    }

    private mapToDetails({ imageUrl, rarity }: CatalogItemDto): CatalogDetailsDto {
        return { imageUrl, rarity };
    }
}
