import type { Logger } from "@/packages/application/logger";
import type { CatalogRow, CatalogSource } from "../sources/catalog.source";
import type { CatalogFileSource } from "./catalog-source.bymykel-file";

export class CatalogSourceByMykelAdapter implements CatalogSource {
    constructor(
        private readonly files: readonly CatalogFileSource[],
        private readonly logger: Logger,
    ) {}

    async load(): Promise<CatalogRow[]> {
        const results = await Promise.allSettled(this.files.map((file) => file.load()));
        results.forEach((result, index) => this.logIfFailed(result, this.files[index]));
        if (results.every((result) => result.status === "rejected")) throw this.firstFailureOf(results);
        const loaded = results.filter((result) => result.status === "fulfilled");
        return this.keepFirstOfEachName(loaded.flatMap(({ value }) => value));
    }

    private logIfFailed(result: PromiseSettledResult<CatalogRow[]>, file?: CatalogFileSource): void {
        if (result.status === "rejected")
            this.logger.log(`Could not load the ${file?.type} items of the catalog: ${this.describe(result.reason)}`);
    }

    private describe(reason: unknown): string {
        return reason instanceof Error ? reason.message : String(reason);
    }

    private firstFailureOf(results: PromiseSettledResult<CatalogRow[]>[]): unknown {
        return results.find((result) => result.status === "rejected")?.reason;
    }

    private keepFirstOfEachName(rows: CatalogRow[]): CatalogRow[] {
        const byName = new Map<string, CatalogRow>();
        rows.forEach((row) => this.keepIfFirst(byName, row));
        return [...byName.values()];
    }

    private keepIfFirst(byName: Map<string, CatalogRow>, row: CatalogRow): void {
        if (!byName.has(row.marketHashName)) byName.set(row.marketHashName, row);
    }
}
