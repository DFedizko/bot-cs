import { CS_APP_ID } from "@/contexts/shared-kernel/domain/cs-app-id";
import type { SteamAssetProperty } from "../../infrastructure/steam/steam-asset-property";
import type { SteamEconItem } from "../../infrastructure/steam/steam-trade-offer";
import type { SteamCall } from "./steam-call";
import type {
    SteamLibraryItem,
    SteamLibraryManager,
    SteamLibraryOffer,
    SteamLibraryTradedItem,
} from "./steam-libraries";
import { mapLibraryItem } from "./steam-library-mapping";

export class SteamInventoryReader {
    private static readonly TRADABLE_CONTEXT = 2;

    constructor(
        private readonly manager: SteamLibraryManager,
        private readonly call: SteamCall,
    ) {}

    async readTradable(appId: number, contextId: number): Promise<SteamEconItem[]> {
        return (await this.readContext(appId, contextId, true)).map(mapLibraryItem);
    }

    async readReceived(offer: SteamLibraryOffer): Promise<readonly SteamAssetProperty[]> {
        const [item, ...others] = await this.readExchanged(offer);
        if (!item?.new_assetid || others.length > 0) return [];
        const contextId = Number(item.new_contextid ?? SteamInventoryReader.TRADABLE_CONTEXT);
        const found =
            (await this.findItem(contextId, item.new_assetid)) ??
            (await this.findUnlocked(contextId, item.new_assetid));
        return found?.asset_properties ?? [];
    }

    private readContext(appId: number, contextId: number, tradableOnly: boolean): Promise<SteamLibraryItem[]> {
        return this.call.run<SteamLibraryItem[]>("getInventoryContents", (resolve, reject) =>
            this.manager.getInventoryContents(appId, contextId, tradableOnly, (error, inventory) =>
                error ? reject(error) : resolve(inventory),
            ),
        );
    }

    private readExchanged(offer: SteamLibraryOffer): Promise<SteamLibraryTradedItem[]> {
        return this.call.run<SteamLibraryTradedItem[]>("getExchangeDetails", (resolve, reject) =>
            offer.getExchangeDetails((error, _status, _tradedAt, received) =>
                error ? reject(error) : resolve(received),
            ),
        );
    }

    private async findUnlocked(searched: number, assetId: string | number): Promise<SteamLibraryItem | undefined> {
        const { TRADABLE_CONTEXT } = SteamInventoryReader;
        return searched === TRADABLE_CONTEXT ? undefined : this.findItem(TRADABLE_CONTEXT, assetId);
    }

    private async findItem(contextId: number, assetId: string | number): Promise<SteamLibraryItem | undefined> {
        const items = await this.readContext(CS_APP_ID, contextId, false);
        return items.find(({ assetid }) => String(assetid) === String(assetId));
    }
}
