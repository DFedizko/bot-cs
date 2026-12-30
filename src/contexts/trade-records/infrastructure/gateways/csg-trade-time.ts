export class CsgTradeTime {
    private static readonly MS_PER_SECOND = 1000;

    static ofDate(reported: string): number {
        return Date.parse(`${reported.replace(" ", "T")}Z`);
    }

    static ofSeconds(seconds: number | null | undefined): number | null {
        return seconds === undefined || seconds === null ? null : seconds * CsgTradeTime.MS_PER_SECOND;
    }
}
