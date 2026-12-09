import type { WantedItemRepository } from "../../application/wanted-item.repository";
import type { WantedItem } from "../../domain/wanted-item/wanted-item";

export interface PersistedWantedItemRepository extends WantedItemRepository {
    findAll(): Promise<WantedItem[]>;
}
