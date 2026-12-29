import { CATALOG_LOG_EVENTS } from "../catalog.log-events";
import type { ItemType } from "@/contexts/shared-kernel/domain/item-type";
import type { Logger } from "@/packages/application/logger";
import type { Validator } from "@/packages/infrastructure/validation/validator";
import type { CatalogRow, CatalogSource } from "../sources/catalog.source";

export interface CatalogFileSource extends CatalogSource {
    readonly type: ItemType;
}

export abstract class CatalogSourceByMykelFile<TEntry> implements CatalogFileSource {
    private static readonly NONE = 0;

    protected constructor(
        readonly type: ItemType,
        private readonly validator: Validator<TEntry>,
        private readonly logger: Logger,
    ) {}

    async load(): Promise<CatalogRow[]> {
        const entries = (await this.readEntries()).filter((entry) => !this.isNotTradable(entry));
        const accepted = entries.map((entry) => this.parseEntry(entry)).filter((entry) => entry !== undefined);
        this.warnAboutRejected(entries.length - accepted.length);
        return accepted.flatMap((entry) => this.mapToRows(entry));
    }

    protected abstract readEntries(): Promise<readonly unknown[]>;

    protected abstract mapToRows(entry: TEntry): CatalogRow[];

    protected reuseMarketNameIfSame(name: string, marketHashName: string): string {
        return name === marketHashName ? marketHashName : name;
    }

    private isNotTradable(entry: unknown): boolean {
        return (
            typeof entry === "object" &&
            entry !== null &&
            "market_hash_name" in entry &&
            entry.market_hash_name === null
        );
    }

    private parseEntry(entry: unknown): TEntry | undefined {
        try {
            return this.validator.validate(entry);
        } catch {
            return undefined;
        }
    }

    private warnAboutRejected(rejected: number): void {
        if (rejected > CatalogSourceByMykelFile.NONE)
            this.logger.warn(CATALOG_LOG_EVENTS.ENTRIES_REJECTED, { itemType: this.type, rejected });
    }
}
