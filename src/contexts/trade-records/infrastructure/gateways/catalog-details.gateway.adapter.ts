import type { CatalogItemDto, CatalogLookup } from "@/contexts/catalog";
import { PhasedItemName } from "@/contexts/shared-kernel/domain/phased-item-name";
import type {
    CatalogDetailsByName,
    CatalogDetailsDto,
    CatalogDetailsGateway,
} from "../../application/list-trade-records/catalog-details.gateway";

export class CatalogDetailsGatewayAdapter implements CatalogDetailsGateway {
    constructor(private readonly lookup: CatalogLookup) {}

    async findByNames(names: string[]): Promise<CatalogDetailsByName> {
        const { items } = await this.lookup.findByNames(names.map((name) => this.catalogNameOf(name)));
        const found = new Map(items.map((item) => [item.marketHashName, this.mapToDetails(item)]));
        return new Map(names.flatMap((name) => this.entryOf(name, found.get(this.catalogNameOf(name)))));
    }

    private catalogNameOf(marketHashName: string): string {
        return PhasedItemName.read(marketHashName).getItemName();
    }

    private entryOf(name: string, details: CatalogDetailsDto | undefined): [string, CatalogDetailsDto][] {
        return details ? [[name, details]] : [];
    }

    private mapToDetails({ imageUrl, rarity }: CatalogItemDto): CatalogDetailsDto {
        return { imageUrl, rarity };
    }
}
