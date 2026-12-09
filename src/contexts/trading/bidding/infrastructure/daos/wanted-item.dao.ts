import type { WantedItemRow } from "./wanted-item.row";

export interface WantedItemDao
    extends WantedItemDao.FindByName, WantedItemDao.FindAll, WantedItemDao.Upsert, WantedItemDao.Delete {}

export namespace WantedItemDao {
    export interface FindByName {
        findByName(accountId: number, name: string): Promise<WantedItemRow | undefined>;
    }

    export interface FindAll {
        findAll(): Promise<WantedItemRow[]>;
    }

    export interface Upsert {
        upsert(row: WantedItemRow): Promise<void>;
    }

    export interface Delete {
        delete(accountId: number, name: string): Promise<void>;
    }
}
