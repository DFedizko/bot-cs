export class CsgTime {
    private static readonly DATE_TIME_GAP = " ";
    private static readonly ISO_GAP = "T";
    private static readonly UTC = "Z";

    static millisecondsOf(reported: string): number | undefined {
        const iso = `${reported.replace(CsgTime.DATE_TIME_GAP, CsgTime.ISO_GAP)}${CsgTime.UTC}`;
        const time = Date.parse(iso);
        return Number.isNaN(time) ? undefined : time;
    }
}
