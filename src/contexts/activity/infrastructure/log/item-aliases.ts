import type { ActivityFact } from "../../application/activity-entry";

export class ItemAliases {
    private static readonly LIMIT = 2_000;
    private readonly aliases = new Map<string, string>();

    resolve(itemId: string): string {
        return this.aliases.get(itemId) ?? itemId;
    }

    learn({ entry, alsoKnownAs }: ActivityFact, isKnown: (itemId: string) => boolean): void {
        if (alsoKnownAs === undefined || !("itemId" in entry)) return;
        if (isKnown(alsoKnownAs) && !isKnown(entry.itemId)) this.set(entry.itemId, alsoKnownAs);
        else this.set(alsoKnownAs, entry.itemId);
    }

    private set(alias: string, itemId: string): void {
        this.aliases.set(alias, itemId);
        if (this.aliases.size <= ItemAliases.LIMIT) return;
        const [oldest] = this.aliases.keys();
        if (oldest !== undefined) this.aliases.delete(oldest);
    }
}
