import type { ItemDetails } from "@/contexts/shared-kernel/events/item-details";
import type { Logger } from "@/packages/application/logger";
import { DetailsFiller } from "../account-activity/details-filler";
import { ACTIVITY_LOG_EVENTS } from "../activity.log-events";
import type { ActivityEntry, LoggedEntry } from "./activity-entry";
import type { ActivitySnapshot } from "./activity-feed";
import type { CatalogDetailsByName, CatalogDetailsGateway } from "./catalog-details.gateway";
import type { ShownEntry, ShownLoggedEntry } from "./watch-activity.response";

type NamedItem = { itemName: string | null; details: ItemDetails | null };
export type CompleteSnapshot = Omit<ActivitySnapshot, "latest"> & { latest: readonly ShownLoggedEntry[] };

export class DetailsCompleter {
    private static readonly STICKER_PREFIX = "Sticker | ";
    private static readonly NOTHING_FOUND: CatalogDetailsByName = new Map();

    constructor(
        private readonly catalog: CatalogDetailsGateway,
        private readonly logger: Logger,
    ) {}

    awaitCatalog(): Promise<void> {
        return this.catalog.awaitLoading();
    }

    async completeSnapshot({ activity, latest, ...snapshot }: ActivitySnapshot): Promise<CompleteSnapshot> {
        const { skins, finished } = activity;
        const found = await this.find([...skins, ...finished, ...latest.map(({ entry }) => entry)]);
        return {
            ...snapshot,
            activity: {
                ...activity,
                skins: skins.map((skin) => this.fillItem(skin, found)),
                finished: finished.map((skin) => this.fillItem(skin, found)),
            },
            latest: latest.map(({ id, entry }) => ({ id, entry: this.fillEntry(entry, found) })),
        };
    }

    async completeEntry({ id, entry }: LoggedEntry): Promise<ShownLoggedEntry> {
        return { id, entry: this.fillEntry(entry, await this.find([entry])) };
    }

    private async find(things: readonly object[]): Promise<CatalogDetailsByName> {
        const names = things.flatMap((thing) => this.namesOf(thing));
        if (names.length === 0) return DetailsCompleter.NOTHING_FOUND;
        try {
            return await this.catalog.findByNames(names);
        } catch (error: unknown) {
            this.logger.warn(ACTIVITY_LOG_EVENTS.CATALOG_UNAVAILABLE, {}, error);
            return DetailsCompleter.NOTHING_FOUND;
        }
    }

    private namesOf({ itemName, details }: Partial<NamedItem>): string[] {
        const stickers = details?.stickers?.map(({ name }) => this.marketNameOf(name)) ?? [];
        return itemName ? [itemName, ...stickers] : stickers;
    }

    private marketNameOf(stickerName: string): string {
        const { STICKER_PREFIX } = DetailsCompleter;
        return stickerName.startsWith(STICKER_PREFIX) ? stickerName : `${STICKER_PREFIX}${stickerName}`;
    }

    private fillItem<TItem extends NamedItem>(item: TItem, found: CatalogDetailsByName): TItem {
        const details = DetailsFiller.fill(item.details, found.get(item.itemName ?? ""));
        return { ...item, details: details && { ...details, stickers: this.fillStickers(details.stickers, found) } };
    }

    private fillStickers(stickers: ItemDetails["stickers"], found: CatalogDetailsByName): ItemDetails["stickers"] {
        return (
            stickers?.map((sticker) => ({
                ...sticker,
                imageUrl: sticker.imageUrl ?? found.get(this.marketNameOf(sticker.name))?.imageUrl ?? null,
            })) ?? null
        );
    }

    private fillEntry(entry: ActivityEntry, found: CatalogDetailsByName): ShownEntry {
        if (!("itemId" in entry)) return entry;
        return this.fillItem({ ...entry, details: "details" in entry ? entry.details : null }, found);
    }
}
