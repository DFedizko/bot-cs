export type SyncCursor = { accountId: number; lastSyncedAt: number; readAt: number };

export interface SyncCursorsDao extends SyncCursorsDao.Find, SyncCursorsDao.Save {}

export namespace SyncCursorsDao {
    export interface Find {
        find(accountId: number): Promise<SyncCursor | undefined>;
    }

    export interface Save {
        save(cursor: SyncCursor): Promise<void>;
    }
}
