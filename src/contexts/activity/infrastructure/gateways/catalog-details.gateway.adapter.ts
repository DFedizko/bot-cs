import type { CatalogItemDto, CatalogLoading, CatalogLookup } from "@/contexts/catalog";
import type { Timer } from "@/packages/infrastructure/deferred-command/timer";
import type {
    CatalogDetailsByName,
    CatalogDetailsDto,
    CatalogDetailsGateway,
} from "../../application/watch-activity/catalog-details.gateway";

export class CatalogDetailsGatewayAdapter implements CatalogDetailsGateway {
    private static readonly LONGEST_WAIT_MS = 5_000;

    constructor(
        private readonly lookup: CatalogLookup,
        private readonly loading: CatalogLoading,
        private readonly timer: Timer,
    ) {}

    async awaitLoading(): Promise<void> {
        await Promise.race([this.loading.warmUp(), this.stopWaiting()]);
    }

    async findByNames(names: readonly string[]): Promise<CatalogDetailsByName> {
        const { items } = await this.lookup.findByNames(names);
        return new Map(items.map((item) => [item.marketHashName, this.mapToDetails(item)]));
    }

    private stopWaiting(): Promise<void> {
        return new Promise((resolve) => this.timer.defer(resolve, CatalogDetailsGatewayAdapter.LONGEST_WAIT_MS));
    }

    private mapToDetails({ imageUrl, type, rarity, wear: wearName }: CatalogItemDto): CatalogDetailsDto {
        return { imageUrl, type, rarity, wearName };
    }
}
