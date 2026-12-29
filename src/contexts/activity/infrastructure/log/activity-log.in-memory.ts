import type { Clock } from "@/packages/application/clock";
import type { ActivityEntry, ActivityFact, TradeEntry } from "../../application/activity-entry";
import type { ActivityLog, ActivitySnapshot, LoggedEntry } from "../../application/activity-log";
import { EMPTY_STATE, type ActivityState } from "../../application/projection/activity-state";
import { applyEntry } from "../../application/projection/apply-entry";
import { isEnding } from "../../application/projection/skin-steps";
import { BoundedSet } from "./bounded-set";
import { ItemAliases } from "./item-aliases";
import { LogCursor, type LogReader } from "./log-cursor";

export class ActivityLogInMemory implements ActivityLog {
    static readonly MAX_ENTRIES = 1_000;
    static readonly LATEST_ENTRIES = 50;
    private static readonly MAX_LIVE_KEYS = 10_000;
    private static readonly MAX_HISTORY_KEYS = 2_000;
    private static readonly MAX_ENDED_TRADES = 2_000;
    private static readonly SEPARATOR = "-";
    private readonly startedAt: number;
    private readonly entries: LoggedEntry[] = [];
    private readonly states = new Map<number, ActivityState>();
    private readonly liveKeys = new BoundedSet(ActivityLogInMemory.MAX_LIVE_KEYS);
    private readonly historyKeys = new BoundedSet(ActivityLogInMemory.MAX_HISTORY_KEYS);
    private readonly endedTrades = new BoundedSet(ActivityLogInMemory.MAX_ENDED_TRADES);
    private readonly aliases = new ItemAliases();
    private readonly wakeUps = new Set<() => void>();
    private position = 0;

    constructor(
        clock: Clock,
        private readonly processId: string,
    ) {
        this.startedAt = clock.now();
    }

    append(fact: ActivityFact): void {
        if (this.liveKeys.has(fact.key)) return;
        const entry = this.identify(fact);
        this.states.set(entry.accountId, applyEntry(this.stateOf(entry.accountId), entry));
        this.liveKeys.add(fact.key);
        if (this.isTrade(entry) && isEnding(entry.kind)) this.endedTrades.add(entry.itemId);
        this.position += 1;
        this.entries.push({ id: this.idOf(this.position), entry });
        if (this.entries.length > ActivityLogInMemory.MAX_ENTRIES) this.entries.shift();
        this.wakeUps.forEach((wake) => wake());
    }

    recall(history: readonly ActivityFact[]): void {
        history.filter((fact) => this.isNews(fact)).forEach((fact) => this.recallFact(fact));
    }

    snapshotOf(accountId: number): ActivitySnapshot {
        const ofAccount = this.entries.filter(({ entry }) => entry.accountId === accountId);
        return {
            id: this.idOf(this.position),
            startedAt: this.startedAt,
            state: this.stateOf(accountId),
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

    private stateOf(accountId: number): ActivityState {
        return this.states.get(accountId) ?? EMPTY_STATE;
    }

    private identify(fact: ActivityFact): ActivityEntry {
        const { entry } = fact;
        if (!("itemId" in entry)) return entry;
        const state = this.stateOf(entry.accountId);
        this.aliases.learn(fact, (itemId) => this.isKnown(state, itemId));
        const itemId = this.aliases.resolve(entry.itemId);
        const known = [...state.skins, ...state.finished].find((skin) => skin.itemId === itemId);
        return { ...entry, itemId, itemName: entry.itemName ?? known?.itemName ?? null };
    }

    private isKnown({ skins, finished }: ActivityState, itemId: string): boolean {
        return [...skins, ...finished].some((skin) => skin.itemId === itemId);
    }

    private isNews({ key, entry }: ActivityFact): boolean {
        if (this.historyKeys.has(key) || !this.isTrade(entry)) return false;
        if (this.liveKeys.has(key)) return entry.profitCents !== null || this.isUnnamedEnding(entry);
        return isEnding(entry.kind) || !this.endedTrades.has(this.aliases.resolve(entry.itemId));
    }

    private isUnnamedEnding({ accountId, itemId, kind }: TradeEntry): boolean {
        const known = this.stateOf(accountId).finished.find((skin) => skin.itemId === this.aliases.resolve(itemId));
        return known?.itemName === null && known.result === kind;
    }

    private isTrade(entry: ActivityEntry): entry is TradeEntry {
        return "profitCents" in entry;
    }

    private recallFact(fact: ActivityFact): void {
        const entry = this.identify(fact);
        this.historyKeys.add(fact.key);
        this.states.set(entry.accountId, applyEntry(this.stateOf(entry.accountId), entry));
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
