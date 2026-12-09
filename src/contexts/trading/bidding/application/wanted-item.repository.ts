import type { AccountId } from "@/contexts/shared-kernel/domain/account-id";
import type { MarketHashName } from "@/contexts/shared-kernel/domain/market-hash-name";
import type { WantedItem } from "../domain/wanted-item/wanted-item";

export interface WantedItemRepository
    extends
        WantedItemRepository.FindByName,
        WantedItemRepository.FindAll,
        WantedItemRepository.Save,
        WantedItemRepository.Remove {}

export namespace WantedItemRepository {
    export interface FindByName {
        findByName(accountId: AccountId, name: MarketHashName): Promise<WantedItem | undefined>;
    }

    export interface FindAll {
        findAll(): Promise<WantedItem[]>;
    }

    export interface Save {
        save(wantedItem: WantedItem): Promise<void>;
    }

    export interface Remove {
        removeByName(accountId: AccountId, name: MarketHashName): Promise<void>;
    }
}
