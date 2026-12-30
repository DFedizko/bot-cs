import type { Clock } from "@/packages/application/clock";
import { AccountActivity } from "../../application/account-activity/account-activity";
import type { ActivityLog } from "../../application/activity-log";
import type { ActivityEntry, LoggedEntry } from "../../application/watch-activity/activity-entry";
import type { ActivityFeed, ActivitySnapshot } from "../../application/watch-activity/activity-feed";
import type { AccountActivitiesInMemory } from "./account-activities.in-memory";
import { LogCursor, type LogReader } from "./log-cursor";

export class ActivityLogInMemory implements ActivityLog, ActivityFeed {
    static readonly MAX_ENTRIES = 1_000;
    static readonly LATEST_ENTRIES = 50;
    private static readonly SEPARATOR = "-";
    private readonly startedAt: number;
    private readonly entries: LoggedEntry[] = [];
    private readonly wakeUps = new Set<() => void>();
    private position = 0;

    constructor(
        private readonly clock: Clock,
        private readonly processId: string,
        private readonly activities: AccountActivitiesInMemory,
    ) {
        this.startedAt = clock.now();
    }

    append(entry: ActivityEntry): void {
        this.position += 1;
        this.entries.push({ id: this.idOf(this.position), entry });
        if (this.entries.length > ActivityLogInMemory.MAX_ENTRIES) this.entries.shift();
        this.wakeUps.forEach((wake) => wake());
    }

    presentOf(accountId: number): ActivitySnapshot {
        const activity = this.activities.find(accountId) ?? new AccountActivity();
        const ofAccount = this.entries.filter(({ entry }) => entry.accountId === accountId);
        return {
            id: this.idOf(this.position),
            startedAt: this.startedAt,
            activity: activity.toPrimitives(this.clock.now()),
            latest: ofAccount.slice(-ActivityLogInMemory.LATEST_ENTRIES),
        };
    }

    holds(id: string): boolean {
        const position = this.positionOf(id);
        return this.idOf(position) === id && position >= this.forgotten() && position <= this.position;
    }

    follow(accountId: number, afterId: string): AsyncIterableIterator<LoggedEntry> {
        return new LogCursor(this.positionOf(afterId), this.readerOf(accountId));
    }

    private readerOf(accountId: number): LogReader {
        return {
            readAfter: (position) => this.readAfter(position, accountId),
            onAppend: (wake) => {
                this.wakeUps.add(wake);
                return () => this.wakeUps.delete(wake);
            },
        };
    }

    private readAfter(position: number, accountId: number): ReturnType<LogReader["readAfter"]> {
        if (position < this.forgotten()) return { position, isTooOld: true };
        const start = position - this.forgotten();
        const index = this.entries.findIndex(
            ({ entry }, candidate) => candidate >= start && entry.accountId === accountId,
        );
        const entry = this.entries[index];
        return { entry, position: entry ? this.forgotten() + index + 1 : this.position, isTooOld: false };
    }

    private forgotten(): number {
        return this.position - this.entries.length;
    }

    private idOf(position: number): string {
        return `${this.processId}${ActivityLogInMemory.SEPARATOR}${position}`;
    }

    private positionOf(id: string): number {
        return Number(id.slice(id.lastIndexOf(ActivityLogInMemory.SEPARATOR) + 1));
    }
}
