import type { AccountId } from "@/contexts/shared-kernel/domain/account-id";
import type { MarketHashName } from "@/contexts/shared-kernel/domain/market-hash-name";
import type { WantedItemRepository } from "../../application/wanted-item.repository";
import { WantedItem, type WantedItemPrimitives } from "../../domain/wanted-item/wanted-item";

export class WantedItemRepositoryCached implements WantedItemRepository {
    private readonly byAccount = new Map<number, Map<string, WantedItemPrimitives>>();

    constructor(private readonly persisted: WantedItemRepository) {}

    async load(): Promise<void> {
        const wantedItems = await this.persisted.findAll();
        wantedItems.forEach((wantedItem) => this.remember(wantedItem));
    }

    async findByName(accountId: AccountId, name: MarketHashName): Promise<WantedItem | undefined> {
        const primitives = this.byAccount.get(accountId.getValue())?.get(name.getValue());
        return primitives && WantedItem.fromPrimitives(primitives);
    }

    async findAll(): Promise<WantedItem[]> {
        const accounts = [...this.byAccount.values()];
        return accounts.flatMap((items) => [...items.values()].map((item) => WantedItem.fromPrimitives(item)));
    }

    async save(wantedItem: WantedItem): Promise<void> {
        await this.persisted.save(wantedItem);
        this.remember(wantedItem);
    }

    async removeByName(accountId: AccountId, name: MarketHashName): Promise<void> {
        await this.persisted.removeByName(accountId, name);
        this.byAccount.get(accountId.getValue())?.delete(name.getValue());
    }

    private remember(wantedItem: WantedItem): void {
        const primitives = wantedItem.toPrimitives();
        this.itemsOf(primitives.accountId).set(primitives.name, primitives);
    }

    private itemsOf(accountId: number): Map<string, WantedItemPrimitives> {
        const items = this.byAccount.get(accountId) ?? new Map<string, WantedItemPrimitives>();
        this.byAccount.set(accountId, items);
        return items;
    }
}
