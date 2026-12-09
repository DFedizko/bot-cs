import type { Clock } from "@/packages/application/clock";
import type { AccountId } from "@/contexts/shared-kernel/domain/account-id";
import type { MarketHashName } from "@/contexts/shared-kernel/domain/market-hash-name";
import type { WantedItemRepository } from "../../application/wanted-item.repository";
import type { WantedItem } from "../../domain/wanted-item/wanted-item";
import type { WantedItemDao } from "../persistence/wanted-item.dao";
import { WantedItemMapper } from "../persistence/wanted-item.mapper";

export class PersistedWantedItemRepository
    implements
        WantedItemRepository.FindByName,
        WantedItemRepository.FindAll,
        WantedItemRepository.Save,
        WantedItemRepository.Remove
{
    constructor(
        private readonly dao: WantedItemDao.FindByName &
            WantedItemDao.FindAll &
            WantedItemDao.Upsert &
            WantedItemDao.Delete,
        private readonly clock: Clock,
    ) {}

    async findByName(accountId: AccountId, name: MarketHashName): Promise<WantedItem | undefined> {
        const row = await this.dao.findByName(accountId.getValue(), name.getValue());
        return row && WantedItemMapper.toAggregate(row);
    }

    async findAll(): Promise<WantedItem[]> {
        const rows = await this.dao.findAll();
        return rows.map((row) => WantedItemMapper.toAggregate(row));
    }

    async save(wantedItem: WantedItem): Promise<void> {
        await this.dao.upsert(WantedItemMapper.toRow(wantedItem, this.clock.now()));
    }

    async removeByName(accountId: AccountId, name: MarketHashName): Promise<void> {
        await this.dao.delete(accountId.getValue(), name.getValue());
    }
}
