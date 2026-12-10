export type SyncCursor = { accountId: number; lastSyncedAt: number; updatedAt: number };

export interface SyncCursorsDao extends SyncCursorsDao.FindLastSyncedAt, SyncCursorsDao.Save {}

export namespace SyncCursorsDao {
    export interface FindLastSyncedAt {
        findLastSyncedAt(accountId: number): Promise<number | undefined>;
    }

    export interface Save {
        save(cursor: SyncCursor): Promise<void>;
    }
}
