export type CheckedMinute = { minute: number; count: number };

export class CheckedItems {
    static readonly MINUTE_MS = 60_000;
    private static readonly MINUTES_KEPT = 60;
    private minutes: readonly CheckedMinute[] = [];

    add(count: number, at: number): void {
        const minute = Math.floor(at / CheckedItems.MINUTE_MS);
        const known = this.minutes.find((checked) => checked.minute === minute)?.count ?? 0;
        const others = this.minutes.filter((checked) => checked.minute !== minute);
        this.minutes = [...others, { minute, count: known + count }].filter(
            (checked) => checked.minute > minute - CheckedItems.MINUTES_KEPT,
        );
    }

    toPrimitives(): readonly CheckedMinute[] {
        return this.minutes;
    }
}
