export const extendEnd = (known: number | null, reported: number | null): number | null =>
    reported === null ? known : Math.max(reported, known ?? reported);
